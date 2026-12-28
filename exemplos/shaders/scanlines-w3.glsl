// W3Labs-EmulAI 4.0.0 - Shader Scanlines (exemplo original W3 Labs)
// Passe unico GLSL estilo RetroArch: apenas linhas de varredura, sem
// mascara RGB - visual limpo para TVs modernas. Preset: scanlines-w3.glslp.

#version 130

#pragma parameter SCAN_STRENGTH "Forca das scanlines" 0.40 0.0 1.0 0.05
#pragma parameter SCAN_BRIGHTNESS "Compensacao de brilho" 1.10 0.5 2.0 0.05

#if defined(VERTEX)
#if __VERSION__ >= 130
#define COMPAT_VARYING out
#define COMPAT_ATTRIBUTE in
#define COMPAT_TEXTURE texture
#else
#define COMPAT_VARYING varying
#define COMPAT_ATTRIBUTE attribute
#define COMPAT_TEXTURE texture2D
#endif
COMPAT_ATTRIBUTE vec4 VertexCoord;
COMPAT_ATTRIBUTE vec4 COLOR;
COMPAT_ATTRIBUTE vec4 TexCoord;
COMPAT_VARYING vec4 COL0;
COMPAT_VARYING vec4 TEX0;
uniform mat4 MVPMatrix;
void main() {
    gl_Position = MVPMatrix * VertexCoord;
    COL0 = COLOR;
    TEX0 = TexCoord;
}
#elif defined(FRAGMENT)
#if __VERSION__ >= 130
#define COMPAT_VARYING in
#define COMPAT_TEXTURE texture
out vec4 FragColor;
#else
#define COMPAT_VARYING varying
#define FragColor gl_FragColor
#define COMPAT_TEXTURE texture2D
#endif
uniform sampler2D Texture;
uniform vec2 OutputSize;
uniform vec2 TextureSize;
uniform vec2 InputSize;
#ifdef PARAMETER_UNIFORM
uniform float SCAN_STRENGTH;
uniform float SCAN_BRIGHTNESS;
#else
#define SCAN_STRENGTH 0.40
#define SCAN_BRIGHTNESS 1.10
#endif
COMPAT_VARYING vec4 TEX0;

void main() {
    vec3 color = COMPAT_TEXTURE(Texture, TEX0.xy).rgb;
    // Uma faixa escura por linha da resolucao original do jogo.
    float phase = fract(TEX0.y * InputSize.y);
    float beam = smoothstep(0.0, 0.5, phase) * smoothstep(1.0, 0.5, phase);
    color *= (1.0 - SCAN_STRENGTH) + SCAN_STRENGTH * beam;
    color *= SCAN_BRIGHTNESS;
    FragColor = vec4(color, 1.0);
}
#endif
