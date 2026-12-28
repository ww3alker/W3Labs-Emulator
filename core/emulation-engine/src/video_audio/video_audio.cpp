// video_audio.cpp — ver video_audio.hpp.
#include "video_audio.hpp"

#include <algorithm>
#include <cstring>

namespace w3::video_audio {

uint32_t bytes_per_pixel(PixelFormat fmt) {
    return fmt == PixelFormat::Rgb565 ? 2u : 4u;
}

void Framebuffer::resize(uint32_t w, uint32_t h, PixelFormat fmt) {
    width = w;
    height = h;
    format = fmt;
    pixels.assign(size_t(w) * h * bytes_per_pixel(fmt), 0);
}

uint32_t Framebuffer::pitch_bytes() const {
    return width * bytes_per_pixel(format);
}

uint32_t rgb565_to_rgba8888(uint16_t px) {
    uint32_t r = (px >> 11) & 0x1F;
    uint32_t g = (px >> 5) & 0x3F;
    uint32_t b = px & 0x1F;
    r = (r << 3) | (r >> 2);
    g = (g << 2) | (g >> 4);
    b = (b << 3) | (b >> 2);
    return (r << 24) | (g << 16) | (b << 8) | 0xFFu;
}

uint32_t xrgb8888_to_rgba8888(uint32_t px) {
    // XRGB8888 (0xXXRRGGBB) -> RGBA8888 empacotado (R<<24|G<<16|B<<8|A).
    return ((px & 0x00FFFFFFu) << 8) | 0xFFu;
}

bool Framebuffer::convert_to_rgba8888(std::vector<uint8_t>& out) const {
    if (width == 0 || height == 0 ||
        pixels.size() < size_t(width) * height * bytes_per_pixel(format))
        return false;
    out.resize(size_t(width) * height * 4);
    for (size_t i = 0, n = size_t(width) * height; i < n; ++i) {
        uint32_t rgba = 0;
        switch (format) {
            case PixelFormat::Rgb565: {
                uint16_t px;
                std::memcpy(&px, pixels.data() + i * 2, 2);
                rgba = rgb565_to_rgba8888(px);
                break;
            }
            case PixelFormat::Xrgb8888: {
                uint32_t px;
                std::memcpy(&px, pixels.data() + i * 4, 4);
                rgba = xrgb8888_to_rgba8888(px);
                break;
            }
            case PixelFormat::Rgba8888:
                std::memcpy(out.data() + i * 4, pixels.data() + i * 4, 4);
                continue;
        }
        out[i * 4 + 0] = uint8_t(rgba >> 24);
        out[i * 4 + 1] = uint8_t(rgba >> 16);
        out[i * 4 + 2] = uint8_t(rgba >> 8);
        out[i * 4 + 3] = uint8_t(rgba);
    }
    return true;
}

AudioRingBuffer::AudioRingBuffer(uint32_t capacity_frames, uint32_t channels,
                                 uint32_t sample_rate)
    : capacity_frames_(capacity_frames ? capacity_frames : 1),
      channels_(channels ? channels : 1),
      sample_rate_(sample_rate),
      buffer_(size_t(capacity_frames_) * channels_, 0) {}

void AudioRingBuffer::push(const int16_t* interleaved, uint32_t frame_count) {
    if (!interleaved || frame_count == 0) return;
    if (frame_count > capacity_frames_) {
        // Mantém só o trecho mais recente que cabe.
        dropped_ += frame_count - capacity_frames_;
        interleaved += size_t(frame_count - capacity_frames_) * channels_;
        frame_count = capacity_frames_;
    }
    uint32_t overflow = (size_frames_ + frame_count > capacity_frames_)
        ? (size_frames_ + frame_count - capacity_frames_) : 0;
    if (overflow) {
        dropped_ += overflow;
        read_pos_ = (read_pos_ + overflow) % capacity_frames_;
        size_frames_ -= overflow;
    }
    uint32_t write_pos = (read_pos_ + size_frames_) % capacity_frames_;
    for (uint32_t i = 0; i < frame_count; ++i) {
        std::memcpy(&buffer_[size_t(write_pos) * channels_],
                    interleaved + size_t(i) * channels_,
                    channels_ * sizeof(int16_t));
        write_pos = (write_pos + 1) % capacity_frames_;
    }
    size_frames_ += frame_count;
}

uint32_t AudioRingBuffer::pop(int16_t* out_interleaved, uint32_t frame_count) {
    if (!out_interleaved || frame_count == 0) return 0;
    uint32_t real = std::min(frame_count, size_frames_);
    for (uint32_t i = 0; i < real; ++i) {
        std::memcpy(out_interleaved + size_t(i) * channels_,
                    &buffer_[size_t(read_pos_) * channels_],
                    channels_ * sizeof(int16_t));
        read_pos_ = (read_pos_ + 1) % capacity_frames_;
    }
    size_frames_ -= real;
    if (real < frame_count) {
        underrun_ += frame_count - real;
        std::memset(out_interleaved + size_t(real) * channels_, 0,
                    size_t(frame_count - real) * channels_ * sizeof(int16_t));
    }
    return real;
}

void AudioRingBuffer::clear() {
    read_pos_ = 0;
    size_frames_ = 0;
}

float pcm16_to_float(int16_t sample) {
    return float(sample) / 32768.0f;
}

}  // namespace w3::video_audio
