// video_audio.hpp — Framebuffer e ring-buffer de áudio simples e honestos.
// Sem GPU, sem resampling sofisticado: só armazenamento e conversão de
// formato (RGB565/XRGB8888 -> RGBA8888, PCM int16 -> float).
#pragma once

#include <cstdint>
#include <vector>

namespace w3::video_audio {

enum class PixelFormat { Rgb565, Xrgb8888, Rgba8888 };

struct Framebuffer {
    uint32_t width = 0;
    uint32_t height = 0;
    PixelFormat format = PixelFormat::Rgba8888;
    std::vector<uint8_t> pixels;  // pitch = width * bytes_por_pixel

    void resize(uint32_t w, uint32_t h, PixelFormat fmt);
    uint32_t pitch_bytes() const;
    // Converte o frame atual para RGBA8888 (destino dimensionado aqui).
    // Retorna false se o framebuffer estiver vazio.
    bool convert_to_rgba8888(std::vector<uint8_t>& out) const;
};

uint32_t bytes_per_pixel(PixelFormat fmt);
// Conversões pontuais (testadas).
uint32_t rgb565_to_rgba8888(uint16_t px);    // empacotado R<<24|G<<16|B<<8|A
uint32_t xrgb8888_to_rgba8888(uint32_t px);

// Ring-buffer de áudio PCM int16 intercalado. push descarta o mais antigo
// quando cheio (contando em dropped_frames); pop preenche com silêncio
// quando falta dado (contando em underrun_frames).
class AudioRingBuffer {
public:
    AudioRingBuffer(uint32_t capacity_frames, uint32_t channels, uint32_t sample_rate);

    void push(const int16_t* interleaved, uint32_t frame_count);
    uint32_t pop(int16_t* out_interleaved, uint32_t frame_count);
    void clear();

    uint32_t available_frames() const { return size_frames_; }
    uint32_t capacity_frames() const { return capacity_frames_; }
    uint32_t channels() const { return channels_; }
    uint32_t sample_rate() const { return sample_rate_; }
    uint64_t dropped_frames() const { return dropped_; }
    uint64_t underrun_frames() const { return underrun_; }

private:
    uint32_t capacity_frames_;
    uint32_t channels_;
    uint32_t sample_rate_;
    std::vector<int16_t> buffer_;
    uint32_t read_pos_ = 0;   // em frames
    uint32_t size_frames_ = 0;
    uint64_t dropped_ = 0;
    uint64_t underrun_ = 0;
};

// PCM int16 -> float [-1, 1).
float pcm16_to_float(int16_t sample);

}  // namespace w3::video_audio
