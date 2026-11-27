import asyncio
import ctypes
import logging
import math
import platform
import threading
import time
from pathlib import Path
from typing import Any

import numpy as np

from .base import DriverCapabilityError, EmulatorDriver, EmulatorUnavailable


logger = logging.getLogger(__name__)

RETRO_DEVICE_JOYPAD = 1
RETRO_PIXEL_FORMAT_RGB565 = 0
RETRO_PIXEL_FORMAT_XRGB8888 = 1

ENVIRONMENT_CALLBACK = ctypes.CFUNCTYPE(ctypes.c_bool, ctypes.c_uint, ctypes.c_void_p)
VIDEO_CALLBACK = ctypes.CFUNCTYPE(None, ctypes.c_void_p, ctypes.c_uint, ctypes.c_uint, ctypes.c_size_t)
AUDIO_CALLBACK = ctypes.CFUNCTYPE(None, ctypes.c_int16, ctypes.c_int16)
AUDIO_BATCH_CALLBACK = ctypes.CFUNCTYPE(ctypes.c_size_t, ctypes.POINTER(ctypes.c_int16), ctypes.c_size_t)
INPUT_POLL_CALLBACK = ctypes.CFUNCTYPE(None)
INPUT_STATE_CALLBACK = ctypes.CFUNCTYPE(ctypes.c_int16, ctypes.c_uint, ctypes.c_uint, ctypes.c_uint, ctypes.c_uint)


class RetroVariable(ctypes.Structure):
    _fields_ = [("key", ctypes.c_char_p), ("value", ctypes.c_char_p)]


class RetroGameGeometry(ctypes.Structure):
    _fields_ = [
        ("base_width", ctypes.c_uint),
        ("base_height", ctypes.c_uint),
        ("max_width", ctypes.c_uint),
        ("max_height", ctypes.c_uint),
        ("aspect_ratio", ctypes.c_float),
    ]


class RetroSystemTiming(ctypes.Structure):
    _fields_ = [("fps", ctypes.c_double), ("sample_rate", ctypes.c_double)]


class RetroAvInfo(ctypes.Structure):
    _fields_ = [("timing", RetroSystemTiming), ("geometry", RetroGameGeometry)]


class RetroSystemInfo(ctypes.Structure):
    _fields_ = [
        ("library_name", ctypes.c_char_p),
        ("library_version", ctypes.c_char_p),
        ("valid_extensions", ctypes.c_char_p),
        ("need_fullpath", ctypes.c_bool),
        ("block_extract", ctypes.c_bool),
    ]


class RetroGameInfo(ctypes.Structure):
    _fields_ = [
        ("path", ctypes.c_char_p),
        ("data", ctypes.c_void_p),
        ("size", ctypes.c_size_t),
        ("meta", ctypes.c_char_p),
    ]


class RetroLogInterface(ctypes.Structure):
    _fields_ = [("log", ctypes.CFUNCTYPE(None, ctypes.c_int, ctypes.c_char_p))]


class LibretroDriver(EmulatorDriver):
    name = "Libretro ctypes"

    def __init__(
        self,
        core_path: Path,
        system_directory: Path,
        save_directory: Path,
        core_options: dict[str, str] | None = None,
        mapping: dict[str, Any] | None = None,
    ) -> None:
        self.core_path = core_path
        self.system_directory = system_directory
        self.save_directory = save_directory
        self.core_options = core_options or {}
        self.mapping = mapping or {}
        self._core: Any = None
        self._environment: ENVIRONMENT_CALLBACK | None = None
        self._video_refresh: VIDEO_CALLBACK | None = None
        self._audio_sample: AUDIO_CALLBACK | None = None
        self._audio_sample_batch: AUDIO_BATCH_CALLBACK | None = None
        self._input_poll: INPUT_POLL_CALLBACK | None = None
        self._input_state: INPUT_STATE_CALLBACK | None = None
        self._allocated: list[Any] = []
        self._variables: dict[str, str] = {}
        self._variable_update = False
        self._pixel_format = RETRO_PIXEL_FORMAT_XRGB8888
        self._geometry = RetroGameGeometry(320, 240, 4096, 4096, 4 / 3)
        self._thread: threading.Thread | None = None
        self._stop_event = threading.Event()
        self._restart_event = threading.Event()
        self._ready_event = threading.Event()
        self._initialization_error: Exception | None = None
        self._pygame: Any = None
        self._window: Any = None
        self._surface: Any = None
        self._game_info: RetroGameInfo | None = None
        self._game_path: Path | None = None
        self._options: dict[str, Any] = {}
        self._joysticks: list[Any] = []
        self._mixer_ready = False
        self._running = False
        self._fps = 0.0
        self._core_name = core_path.stem
        self._fullscreen = False

    async def launch(self, game_path: Path, options: dict[str, Any]) -> None:
        if not self.core_path.is_file():
            raise EmulatorUnavailable(f"Core não encontrado: {self.core_path}")
        self._game_path = game_path
        self._options = options
        self.save_directory.mkdir(parents=True, exist_ok=True)
        await asyncio.to_thread(self._initialize)
        if self._initialization_error:
            raise EmulatorUnavailable(str(self._initialization_error)) from self._initialization_error
        self._running = True
        self._thread = threading.Thread(target=self._run, name=f"w3labs-{self._core_name}", daemon=True)
        self._thread.start()

    def _initialize(self) -> None:
        try:
            if platform.system() == "Windows":
                self._core = ctypes.WinDLL(str(self.core_path))
            else:
                self._core = ctypes.CDLL(str(self.core_path))
            self._bind_api()
            self._environment = ENVIRONMENT_CALLBACK(self._environment_callback)
            self._video_refresh = VIDEO_CALLBACK(self._video_callback)
            self._audio_sample = AUDIO_CALLBACK(self._audio_callback)
            self._audio_sample_batch = AUDIO_BATCH_CALLBACK(self._audio_batch_callback)
            self._input_poll = INPUT_POLL_CALLBACK(self._input_poll_callback)
            self._input_state = INPUT_STATE_CALLBACK(self._input_state_callback)
            self._core.retro_set_environment(self._environment)
            self._core.retro_set_video_refresh(self._video_refresh)
            self._core.retro_set_audio_sample(self._audio_sample)
            self._core.retro_set_audio_sample_batch(self._audio_sample_batch)
            self._core.retro_set_input_poll(self._input_poll)
            self._core.retro_set_input_state(self._input_state)
            self._core.retro_init()
            self._initialize_pygame()
            path = str(self._game_path).encode("utf-8")
            self._game_info = RetroGameInfo(path=path, data=None, size=0, meta=None)
            if not self._core.retro_load_game(ctypes.byref(self._game_info)):
                raise EmulatorUnavailable("O core não conseguiu carregar esta ROM.")
            if self._geometry.base_width and self._geometry.base_height:
                self._surface = self._pygame.Surface((self._geometry.base_width, self._geometry.base_height))
            self._ready_event.set()
        except Exception as error:
            logger.exception("Falha ao inicializar o core %s", self.core_path)
            self._initialization_error = error
            self._ready_event.set()

    def _bind_api(self) -> None:
        signatures = {
            "retro_set_environment": ([ENVIRONMENT_CALLBACK], None),
            "retro_set_video_refresh": ([VIDEO_CALLBACK], None),
            "retro_set_audio_sample": ([AUDIO_CALLBACK], None),
            "retro_set_audio_sample_batch": ([AUDIO_BATCH_CALLBACK], None),
            "retro_set_input_poll": ([INPUT_POLL_CALLBACK], None),
            "retro_set_input_state": ([INPUT_STATE_CALLBACK], None),
            "retro_init": ([], None),
            "retro_run": ([], None),
            "retro_reset": ([], None),
            "retro_deinit": ([], None),
            "retro_load_game": ([ctypes.POINTER(RetroGameInfo)], ctypes.c_bool),
            "retro_unload_game": ([], None),
            "retro_serialize_size": ([], ctypes.c_size_t),
            "retro_serialize": ([ctypes.c_void_p, ctypes.c_size_t], ctypes.c_bool),
            "retro_unserialize": ([ctypes.c_void_p, ctypes.c_size_t], ctypes.c_bool),
            "retro_get_system_info": ([ctypes.POINTER(RetroSystemInfo)], None),
        }
        for name, (arguments, result) in signatures.items():
            function = getattr(self._core, name)
            function.argtypes = arguments
            function.restype = result

    def _initialize_pygame(self) -> None:
        try:
            import pygame

            self._pygame = pygame
            pygame.mixer.pre_init(48000, -16, 2, 1024)
            pygame.init()
            pygame.joystick.init()
            self._mixer_ready = True
            pygame.display.set_caption(f"W3Labs — {self._game_path.stem if self._game_path else self._core_name}")
            self._window = pygame.display.set_mode((1280, 720), pygame.RESIZABLE)
            if self._options.get("fullscreen", True):
                info = pygame.display.Info()
                self._window = pygame.display.set_mode((info.current_w, info.current_h), pygame.FULLSCREEN)
                self._fullscreen = True
            self._joysticks = [pygame.joystick.Joystick(index) for index in range(pygame.joystick.get_count())]
            for joystick in self._joysticks:
                joystick.init()
        except Exception:
            logger.warning("Áudio ou controle indisponível; o core continuará sem esses recursos.", exc_info=True)
            if self._pygame and self._window is None:
                self._pygame.display.init()
                self._window = self._pygame.display.set_mode((1280, 720))

    def _run(self) -> None:
        if not self._core or not self._pygame:
            self._running = False
            return
        last_time = time.perf_counter()
        frames = 0
        fps_started = last_time
        try:
            while not self._stop_event.is_set():
                for event in self._pygame.event.get():
                    if event.type == self._pygame.QUIT:
                        self._stop_event.set()
                if self._restart_event.is_set():
                    self._restart_event.clear()
                    self._core.retro_unload_game()
                    self._core.retro_reset()
                    if not self._core.retro_load_game(ctypes.byref(self._game_info)):
                        self._stop_event.set()
                        break
                self._core.retro_run()
                self._render()
                frames += 1
                now = time.perf_counter()
                if now - fps_started >= 1:
                    self._fps = frames / (now - fps_started)
                    frames = 0
                    fps_started = now
                target_fps = 60
                delay = 1 / target_fps - (now - last_time)
                if delay > 0:
                    self._stop_event.wait(delay)
                last_time = time.perf_counter()
        except Exception:
            logger.exception("Core %s encerrou com erro", self._core_name)
        finally:
            self._running = False
            self._pygame.display.quit()
            try:
                self._core.retro_unload_game()
                self._core.retro_deinit()
            except Exception:
                logger.debug("Core já havia sido descarregado", exc_info=True)
            self._pygame.quit()

    def _render(self) -> None:
        if not self._window or not self._surface:
            return
        window_width, window_height = self._window.get_size()
        surface_width, surface_height = self._surface.get_size()
        try:
            render_scale = max(1, min(4, int(str(self._options.get("resolution", "1x")).rstrip("xX"))))
        except ValueError:
            render_scale = 1
        source = self._surface
        if render_scale > 1:
            source = self._pygame.transform.smoothscale(
                source, (surface_width * render_scale, surface_height * render_scale)
            )
        surface_width, surface_height = source.get_size()
        scale = min(window_width / surface_width, window_height / surface_height)
        target = (max(1, int(surface_width * scale)), max(1, int(surface_height * scale)))
        shader = self._options.get("shader", "bilinear")
        if shader == "nearest":
            frame = self._pygame.transform.scale(source, target)
        else:
            frame = self._pygame.transform.smoothscale(source, target)
        if shader == "crt":
            scanlines = self._pygame.Surface(target, self._pygame.SRCALPHA)
            for y in range(0, target[1], 4):
                self._pygame.draw.line(scanlines, (0, 0, 0, 58), (0, y), (target[0], y), 1)
            frame.blit(scanlines, (0, 0))
        position = ((window_width - target[0]) // 2, (window_height - target[1]) // 2)
        self._window.fill((5, 7, 12))
        self._window.blit(frame, position)
        self._pygame.display.flip()

    def _environment_callback(self, command: int, data: int | None) -> bool:
        if command == 3:
            return self._set_bool(data, False)
        if command == 9:
            return self._set_string(data, str(self.system_directory))
        if command == 30:
            return self._set_string(data, str(self.system_directory))
        if command == 31:
            return self._set_string(data, str(self.save_directory))
        if command == 19:
            return self._set_string(data, str(self.core_path.parent))
        if command == 10:
            self._pixel_format = ctypes.cast(data, ctypes.POINTER(ctypes.c_int))[0]
            return True
        if command == 15:
            variable = ctypes.cast(data, ctypes.POINTER(RetroVariable)).contents
            key = variable.key.decode("utf-8", "replace")
            value = self.core_options.get(key, self._variables.get(key))
            if value is None:
                return False
            encoded = value.encode("utf-8")
            self._allocated.append(ctypes.create_string_buffer(encoded))
            variable.value = encoded
            return True
        if command == 16:
            variables = ctypes.cast(data, ctypes.POINTER(RetroVariable))
            index = 0
            while variables[index].key:
                key = variables[index].key.decode("utf-8", "replace")
                value = variables[index].value.decode("utf-8", "replace") if variables[index].value else ""
                options = value.split("|") if value else []
                default = options[0].rsplit(";", 1)[-1] if options else ""
                self._variables[key] = self.core_options.get(key, default)
                index += 1
            return True
        if command == 17:
            return self._set_bool(data, self._variable_update)
        if command in {18, 6, 11, 13, 33, 34, 35, 36, 44}:
            return True
        if command == 37:
            geometry = ctypes.cast(data, ctypes.POINTER(RetroGameGeometry)).contents
            self._geometry = RetroGameGeometry.from_buffer_copy(geometry)
            if self._pygame and self._surface:
                width = geometry.base_width or self._surface.get_width()
                height = geometry.base_height or self._surface.get_height()
                if width and height and (width, height) != self._surface.get_size():
                    self._surface = self._pygame.Surface((width, height))
            return True
        if command == 32:
            av_info = ctypes.cast(data, ctypes.POINTER(RetroAvInfo)).contents
            self._geometry = RetroGameGeometry.from_buffer_copy(av_info.geometry)
            return True
        if command == 27:
            log_callback = ctypes.CFUNCTYPE(None, ctypes.c_int, ctypes.c_char_p)(
                lambda level, message: logger.log(max(logging.DEBUG, logging.ERROR - min(level, 3) * 10), "%s", message.decode("utf-8", "replace"))
            )
            interface = ctypes.cast(data, ctypes.POINTER(RetroLogInterface)).contents
            interface.log = log_callback
            self._allocated.append(log_callback)
            return True
        if command in {52, 53, 54}:
            return True
        if command == 14 or command == 41:
            return False
        return False

    @staticmethod
    def _set_bool(data: int | None, value: bool) -> bool:
        if data:
            ctypes.cast(data, ctypes.POINTER(ctypes.c_bool))[0] = value
            return True
        return False

    def _set_string(self, data: int | None, value: str) -> bool:
        if not data:
            return False
        buffer = ctypes.create_string_buffer(value.encode("utf-8") + b"\0")
        self._allocated.append(buffer)
        ctypes.cast(data, ctypes.POINTER(ctypes.c_void_p))[0] = ctypes.addressof(buffer)
        return True

    def _video_callback(self, data: int | None, width: int, height: int, pitch: int) -> None:
        if not data or not width or not height or self._pygame is None:
            return
        try:
            if self._pixel_format == RETRO_PIXEL_FORMAT_XRGB8888:
                source = np.ctypeslib.as_array((ctypes.c_uint32 * (pitch // 4)).from_address(data), shape=(height, pitch // 4))
                rgb = np.stack(((source >> 16) & 255, (source >> 8) & 255, source & 255), axis=-1)[:, :width]
            elif self._pixel_format == RETRO_PIXEL_FORMAT_RGB565:
                source = np.ctypeslib.as_array((ctypes.c_uint16 * (pitch // 2)).from_address(data), shape=(height, pitch // 2))
                red = ((source >> 11) & 31) << 3
                green = ((source >> 5) & 63) << 2
                blue = (source & 31) << 3
                rgb = np.stack((red, green, blue), axis=-1)[:, :width]
            else:
                return
            self._pygame.surfarray.blit_array(self._surface, np.ascontiguousarray(rgb.transpose(1, 0, 2)))
        except Exception:
            logger.debug("Frame ignorado pelo conversor de vídeo", exc_info=True)

    def _audio_callback(self, left: int, right: int) -> None:
        self._play_audio(np.array([[left, right]], dtype=np.int16))

    def _audio_batch_callback(self, data: Any, frames: int) -> int:
        if not data or not frames:
            return frames
        samples = np.ctypeslib.as_array(data, shape=(frames * 2,)).reshape(-1, 2).copy()
        self._play_audio(samples)
        return frames

    def _play_audio(self, samples: np.ndarray) -> None:
        if not self._mixer_ready or not self._pygame:
            return
        try:
            sound = self._pygame.sndarray.make_sound(samples)
            sound.play()
        except Exception:
            self._mixer_ready = False

    def _input_poll_callback(self) -> None:
        if self._pygame:
            self._pygame.event.pump()

    def _input_state_callback(self, port: int, device: int, index: int, button_id: int) -> int:
        if device != RETRO_DEVICE_JOYPAD or port >= len(self._joysticks):
            return 0
        joystick = self._joysticks[port]
        button_map = self.mapping.get("buttons", {})
        standard_map = {
            0: 1, 1: 3, 2: 6, 3: 7, 4: 4, 5: 5, 6: 6, 7: 7,
            8: 0, 9: 2, 10: 4, 11: 5, 12: 6, 13: 7, 14: 8, 15: 9,
        }
        if button_id <= 15:
            physical = int(button_map.get(str(button_id), standard_map.get(button_id, -1)))
            if 0 <= physical < joystick.get_numbuttons():
                value = joystick.get_button(physical)
                threshold = 0.5 if button_id in (12, 13) else 0.0
                if threshold and not value:
                    axis = self._axis_value(joystick, 4 if button_id == 12 else 5)
                    value = axis > threshold
                return int(bool(value))
        if button_id == 16:
            return int(joystick.get_hat(0)[1] > 0)
        if button_id == 17:
            return int(joystick.get_hat(0)[1] < 0)
        if button_id == 18:
            return int(joystick.get_hat(0)[0] < 0)
        if button_id == 19:
            return int(joystick.get_hat(0)[0] > 0)
        if button_id in (0, 1, 2, 3):
            axis_map = {0: (0, -1), 1: (0, 1), 2: (1, -1), 3: (1, 1)}
            axis, direction = axis_map[button_id]
            return int(self._axis_value(joystick, axis) * direction > float(self.mapping.get("deadzone", 0.18)))
        return 0

    @staticmethod
    def _axis_value(joystick: Any, axis: int) -> float:
        if axis >= joystick.get_numaxes():
            return 0.0
        return float(joystick.get_axis(axis))

    async def wait(self) -> None:
        if self._thread:
            await asyncio.to_thread(self._thread.join)

    async def stop(self) -> None:
        self._stop_event.set()
        if self._thread:
            await asyncio.to_thread(self._thread.join, 5)

    async def save_state(self, path: Path, slot: int) -> Path:
        size = int(self._core.retro_serialize_size())
        if size <= 0:
            raise DriverCapabilityError("Este core não oferece serialização de Save States.")
        buffer = ctypes.create_string_buffer(size)
        if not self._core.retro_serialize(buffer, size):
            raise DriverCapabilityError("O core não conseguiu salvar o estado.")
        path.parent.mkdir(parents=True, exist_ok=True)
        temporary = path.with_suffix(path.suffix + ".tmp")
        await asyncio.to_thread(temporary.write_bytes, buffer.raw)
        await asyncio.to_thread(temporary.replace, path)
        return path

    async def load_state(self, path: Path, slot: int) -> None:
        if not path.is_file():
            raise DriverCapabilityError("O arquivo deste Save State não existe.")
        payload = await asyncio.to_thread(path.read_bytes)
        buffer = ctypes.create_string_buffer(payload)
        if not self._core.retro_unserialize(buffer, len(payload)):
            raise DriverCapabilityError("O core não conseguiu carregar o estado.")

    async def restart(self) -> None:
        self._restart_event.set()

    async def toggle_fullscreen(self) -> bool:
        if not self._pygame or not self._window:
            raise DriverCapabilityError("Janela de emulação indisponível.")
        self._fullscreen = not self._fullscreen
        flags = self._pygame.FULLSCREEN if self._fullscreen else self._pygame.RESIZABLE
        self._window = self._pygame.display.set_mode(self._window.get_size(), flags)
        return self._fullscreen

    async def screenshot(self, path: Path) -> Path:
        if not self._surface:
            raise DriverCapabilityError("Nenhum frame está disponível para captura.")
        path.parent.mkdir(parents=True, exist_ok=True)
        await asyncio.to_thread(self._pygame.image.save, self._surface, str(path), "png")
        return path

    def telemetry(self) -> dict[str, Any]:
        return {
            "status": "running" if self._running else "stopped",
            "fps": round(self._fps, 1),
            "driver": self.name,
            "core": self._core_name,
            "fullscreen": self._fullscreen,
        }
