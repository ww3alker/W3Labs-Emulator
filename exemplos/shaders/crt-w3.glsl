// W3Labs-EmulAI 4.0.0 - Shader CRT (exemplo original W3 Labs)
// Passe unico GLSL estilo RetroArch: mascara RGB de tubo + scanlines
// suaves + vinheta leve. Usado pelo preset crt-w3.glslp ao lado.
// Parametros ajustaveis (PARAMETER_UNIFORM) aparecem no menu do core.

#version 130

#pragma parameter CRT_MASK "Mascara RGB do tubo" 0.35 0.0 1.0 0.05
#pragma parameter CRT_SCAN "Forca das scanlines" 0.30 0.0 1.0 0.05
#pragma parameter CRT_VIGNETTE "Vinheta" 0.25 0.0 1.0 0.05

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
uniform float CRT_MASK;
uniform float CRT_SCAN;
uniform float CRT_VIGNETTE;
#else
#define CRT_MASK 0.35
#define CRT_SCAN 0.30
#define CRT_VIGNETTE 0.25
#endif
COMPAT_VARYING vec4 TEX0;

void main() {
    vec3 color = COMPAT_TEXTURE(Texture, TEX0.xy).rgb;

    // Mascara RGB: cada coluna de pixels favorece um canal (fosforo).
    float column = mod(gl_FragCoord.x, 3.0);
    vec3 mask = vec3(1.0 - CRT_MASK);
    if (column < 1.0) mask.r = 1.0;
    else if (column < 2.0) mask.g = 1.0;
    else mask.b = 1.0;
    color *= mask;

    // Scanlines: escurece entre as linhas da resolucao original.
    float line = sin(TEX0.y * InputSize.y * 3.14159265);
    color *= 1.0 - CRT_SCAN * (0.5 + 0.5 * line);

    // Vinheta suave nas bordas.
    vec2 uv = TEX0.xy - 0.5;
    color *= 1.0 - CRT_VIGNETTE * dot(uv, uv) * 2.0;

    FragColor = vec4(color, 1.0);
}
#endif
