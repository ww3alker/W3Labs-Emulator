// W3Labs-EmulAI 4.0.0 - Shader LCD (exemplo original W3 Labs)
// Passe unico GLSL estilo RetroArch: grade de pixels de portatil
// (Game Boy/GBA/DS) com subpixels verticais. Preset: lcd-w3.slangp
// (o passe e GLSL; cores Vulkan usam o mesmo preset apontando para um
// passe .slang equivalente - veja o comentario no .slangp).

#version 130

#pragma parameter LCD_GRID "Grade do LCD" 0.30 0.0 1.0 0.05
#pragma parameter LCD_SUBPIXEL "Subpixels RGB" 0.25 0.0 1.0 0.05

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
uniform float LCD_GRID;
uniform float LCD_SUBPIXEL;
#else
#define LCD_GRID 0.30
#define LCD_SUBPIXEL 0.25
#endif
COMPAT_VARYING vec4 TEX0;

void main() {
    vec3 color = COMPAT_TEXTURE(Texture, TEX0.xy).rgb;

    // Grade: escurece as bordas de cada pixel original (X e Y).
    vec2 cell = fract(TEX0.xy * InputSize);
    vec2 edge = smoothstep(0.0, 0.18, cell) * smoothstep(1.0, 0.82, cell);
    color *= 1.0 - LCD_GRID * (1.0 - edge.x * edge.y);

    // Subpixels verticais RGB dentro de cada pixel original.
    float sub = fract(TEX0.x * InputSize.x * 3.0);
    vec3 tint = vec3(1.0 - LCD_SUBPIXEL);
    if (sub < 0.333) tint.r = 1.0;
    else if (sub < 0.666) tint.g = 1.0;
    else tint.b = 1.0;
    color *= tint;

    FragColor = vec4(color, 1.0);
}
#endif
