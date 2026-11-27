import asyncio
import logging
import threading
from collections.abc import Callable

from ..events import event_bus


logger = logging.getLogger(__name__)


class GamepadWatcher:
    def __init__(self, on_quick_menu: Callable[[], None], deadzone: float = 0.18) -> None:
        self.on_quick_menu = on_quick_menu
        self.deadzone = deadzone
        self._stop_event = threading.Event()
        self._thread: threading.Thread | None = None

    def start(self) -> None:
        if self._thread and self._thread.is_alive():
            return
        self._stop_event.clear()
        self._thread = threading.Thread(target=self._run, name="w3labs-gamepad", daemon=True)
        self._thread.start()

    def stop(self) -> None:
        self._stop_event.set()
        if self._thread:
            self._thread.join(timeout=1)

    def _run(self) -> None:
        try:
            import pygame

            pygame.joystick.init()
            joysticks = [pygame.joystick.Joystick(index) for index in range(pygame.joystick.get_count())]
            for joystick in joysticks:
                joystick.init()
            previous_quick_menu = False
            while not self._stop_event.is_set():
                pygame.event.pump()
                quick_menu = False
                for joystick in joysticks:
                    button_count = joystick.get_numbuttons()
                    select = joystick.get_button(6) if button_count > 6 else False
                    start = joystick.get_button(7) if button_count > 7 else False
                    guide = any(
                        joystick.get_button(index)
                        for index in (10, 16)
                        if index < button_count
                    )
                    quick_menu = quick_menu or guide or (select and start)
                if quick_menu and not previous_quick_menu:
                    asyncio.run(self.on_quick_menu())
                previous_quick_menu = quick_menu
                self._stop_event.wait(1 / 30)
            for joystick in joysticks:
                joystick.quit()
            pygame.joystick.quit()
        except Exception:
            logger.exception("Monitor de controle indisponível")


async def publish_quick_menu(game_id: int) -> None:
    await event_bus.publish("emulator.quick_menu", {"game_id": game_id})
