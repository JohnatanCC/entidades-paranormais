# As texturas em pixel dos objetos low poly (11/dez): 32 x 32 px = 1 m, sem costura; desde 12/dez todas na fórmula dos
# blocos das construções (ver _celulas e _sombrear). Pintadas por código, com sorteio fixo (saem iguais
# toda vez). Grava em modelos/lowpoly/texturas/<nome>.png; o estilo.py junta tudo num atlas.
# Roda dentro do Blender (só para gravar o PNG): o estilo.py chama pintar_todas().
import math
import os
import random

import bpy

N = 32


def _ruido(sorte, celulas):
    """Ruído suave que dá a volta (sem costura): uma grade de celulas x celulas sorteada, interpolada."""
    g = [[sorte.random() for _ in range(celulas)] for _ in range(celulas)]

    def f(x, y):
        fx, fy = x / N * celulas, y / N * celulas
        x0, y0 = int(fx) % celulas, int(fy) % celulas
        x1, y1 = (x0 + 1) % celulas, (y0 + 1) % celulas
        tx, ty = fx - int(fx), fy - int(fy)
        tx, ty = tx * tx * (3 - 2 * tx), ty * ty * (3 - 2 * ty)
        a = g[y0][x0] * (1 - tx) + g[y0][x1] * tx
        b = g[y1][x0] * (1 - tx) + g[y1][x1] * tx
        return a * (1 - ty) + b * ty
    return f


def _tons(base, n, de=0.62, ate=1.28):
    """n tons da cor base, do escuro ao claro (o escuro puxa um pouco para o roxo frio, como as texturas do cenário)."""
    out = []
    for i in range(n):
        t = i / (n - 1)
        k = de + (ate - de) * t
        c = [min(1.0, b * k) for b in base]
        if t < 0.4:
            w = (0.4 - t) * 0.25
            c = [x * (1 - w) + s * w for x, s in zip(c, (0.10, 0.09, 0.14))]
        out.append(tuple(c))
    return out


def _quantiza(v, n):
    return max(0, min(n - 1, int(v * n)))


def _rachaduras(img, sorte, quantas, cor, comp=(5, 11)):
    """Linhas finas que andam em zigue-zague (dão a volta na borda)."""
    for _ in range(quantas):
        x, y = sorte.randrange(N), sorte.randrange(N)
        dx, dy = sorte.choice(((1, 0), (0, 1), (1, 1), (1, -1)))
        for _ in range(sorte.randint(*comp)):
            img[y % N][x % N] = cor
            if sorte.random() < 0.35:
                dx, dy = sorte.choice(((1, 0), (0, 1), (1, 1), (1, -1)))
            x, y = x + dx, y + dy


# ---- a fórmula das texturas (12/dez, a das construções, a pedido): formas com o tom delas (placas, torrões, tábuas,
# tufos), a luz de cima (a borda de cima clara, a de baixo escura: o relevo), as frestas escuras e as imperfeições
# planejadas (lascas, escorridos, musgo nas frestas). Nem realista nem pixelizada demais: 5 ou 6 tons por material.
def _celulas(sorte, n):
    """Células (Voronoi) que dão a volta: para cada pixel, (a célula, a distância ao centro dela, a folga até a vizinha)."""
    pts = [(sorte.random() * N, sorte.random() * N) for _ in range(n)]
    out = [[None] * N for _ in range(N)]
    for y in range(N):
        for x in range(N):
            ds = []
            for i, (px, py) in enumerate(pts):
                dx, dy = abs(x + 0.5 - px), abs(y + 0.5 - py)
                ds.append((math.hypot(min(dx, N - dx), min(dy, N - dy)), i))
            ds.sort()
            out[y][x] = (ds[0][1], ds[0][0], ds[1][0] - ds[0][0])
    return out


def _sombrear(H, B, T, luz=1.0):
    """O relevo: o pixel mais alto que o vizinho de baixo (e da direita) pega a luz de cima; o mais baixo, a sombra."""
    n = len(T)
    return [[T[_quantiza(B[y][x] + luz * (H[y][x] - 0.6 * H[(y + 1) % N][x] - 0.4 * H[y][(x + 1) % N]), n)]
             for x in range(N)] for y in range(N)]


def _lascas(H, sorte, n, raio=(1.2, 2.4), fundo=0.35):
    """Lascas: buracos rasos e redondos (a borda de baixo pega a luz, a de cima fica na sombra)."""
    for _ in range(n):
        cx, cy, r = sorte.randrange(N), sorte.randrange(N), sorte.uniform(*raio)
        for dy in range(-3, 4):
            for dx in range(-3, 4):
                d = math.hypot(dx, dy)
                if d < r:
                    H[(cy + dy) % N][(cx + dx) % N] -= fundo * (1 - d / r)


def pedra(sorte, base=(0.35, 0.33, 0.40), musgo=0.0):
    """A pedra das lápides e das cruzes: a face trabalhada em placas de tom quase igual, as emendas finas que somem, as
    lascas, os escorridos da chuva; musgo > 0 cresce nas emendas e nas lascas (com a borda de cima clara)."""
    T = _tons(base, 6, 0.55, 1.3)
    M = _tons((0.22, 0.29, 0.13), 5, 0.6, 1.4)
    cel, fino, grande, m = _celulas(sorte, 6), _ruido(sorte, 16), _ruido(sorte, 4), _ruido(sorte, 6)
    tom = [sorte.uniform(-0.07, 0.07) for _ in range(6)]
    H = [[0.75 + 0.12 * fino(x, y) for x in range(N)] for y in range(N)]
    emenda = [[cel[y][x][2] < 0.7 and m(x, y) > 0.58 for x in range(N)] for y in range(N)]
    for y in range(N):
        for x in range(N):
            if emenda[y][x]:
                H[y][x] -= 0.25
    _lascas(H, sorte, 3, (1.0, 1.8), 0.25)
    B = [[0.45 + tom[cel[y][x][0]] + 0.12 * (grande(x, y) - 0.5) + 0.05 * (sorte.random() - 0.5) for x in range(N)] for y in range(N)]
    for _ in range(4):  # os escorridos: a chuva que escurece de cima para baixo, afinando
        x, y0, comp = sorte.randrange(N), sorte.randrange(N), sorte.randint(6, 13)
        for i in range(comp):
            B[(y0 + i) % N][x] -= 0.09 * (1 - i / comp)
    img = _sombrear(H, B, T, 1.3)
    for y in range(N):
        for x in range(N):
            if emenda[y][x]:
                img[y][x] = T[1]
    for _ in range(5):  # as pintas claras (o brilho do grão)
        img[sorte.randrange(N)][sorte.randrange(N)] = T[5]
    if musgo:
        for y in range(N):
            for x in range(N):
                perto = any(emenda[(y + dy) % N][(x + dx) % N] or H[(y + dy) % N][(x + dx) % N] < 0.55
                            for dy in (-1, 0, 1) for dx in (-1, 0, 1))
                if (perto and m(x, y) > 0.66 - musgo * 0.3) or m(x, y) > 1.12 - musgo * 0.45:
                    alto = 0.5 + 0.3 * fino(x, y) + 0.15 * sorte.random()
                    img[y][x] = M[_quantiza(alto, 5)]
        for y in range(N):  # o tufo de musgo: a borda de cima clara, a de baixo escura
            for x in range(N):
                if img[y][x] in M:
                    if img[(y - 1) % N][x] not in M:
                        img[y][x] = M[4]
                    elif img[(y + 1) % N][x] not in M:
                        img[y][x] = M[0]
    return img


def casca(sorte, base=(0.28, 0.23, 0.19)):
    """A casca: as placas compridas (no comprimento, v) de larguras diferentes, cada uma com o seu tom e o lombo claro;
    os sulcos fundos entre elas, as quebras de través, um nó e um pouco de líquen."""
    T = _tons(base, 6, 0.5, 1.35)
    L = _tons((0.42, 0.45, 0.36), 3, 0.8, 1.2)
    fino = _ruido(sorte, 16)
    cortes, x = [], 0
    while x < N:
        cortes.append(x)
        x += sorte.randint(3, 7)
    cortes[-1:] = [] if N - cortes[-1] < 3 else cortes[-1:]
    placa = [max(i for i, c in enumerate(cortes) if c <= x) for x in range(N)]
    quebra = {i: [sorte.randrange(N) for _ in range(2)] for i in range(len(cortes))}
    tom = [sorte.uniform(-0.1, 0.1) for _ in cortes]
    H, B = [[0.0] * N for _ in range(N)], [[0.0] * N for _ in range(N)]
    for y in range(N):
        for x in range(N):
            i = placa[x]
            ini, fim = cortes[i], (cortes[i + 1] if i + 1 < len(cortes) else N)
            meio, meia = (ini + fim - 1) / 2, max(1, (fim - ini) / 2)
            H[y][x] = 0.9 - 0.4 * ((x - meio) / meia) ** 2 + 0.08 * fino(x, y)
            if x == ini:
                H[y][x] = 0.0  # o sulco
            if any(abs(y - q) < 1 for q in quebra[i]):
                H[y][x] -= 0.35
            B[y][x] = 0.42 + tom[i] + 0.1 * (fino(x, y) - 0.5) + 0.06 * (sorte.random() - 0.5)
    img = _sombrear(H, B, T, 0.9)
    for y in range(N):
        for x in range(N):
            if H[y][x] <= 0.05:
                img[y][x] = T[0]
    cx, cy = sorte.randrange(N), sorte.randrange(N)  # o nó: o anel escuro e o miolo
    for dy in range(-3, 4):
        for dx in range(-2, 3):
            d = (dx / 2.2) ** 2 + (dy / 3.2) ** 2
            if d < 1:
                img[(cy + dy) % N][(cx + dx) % N] = T[0] if d > 0.5 else (T[3] if dy < 0 else T[1])
    m = _ruido(sorte, 5)  # o líquen, pouco
    for y in range(N):
        for x in range(N):
            if m(x, y) > 0.84 and H[y][x] > 0.6 and sorte.random() < 0.6:
                img[y][x] = L[_quantiza(fino(x, y), 3)]
    return img


def musgo(sorte):
    """O musgo: tufos redondos (cúpulas) com o alto claro e a borda escura, as frestas fundas, os esporos amarelados."""
    T = _tons((0.20, 0.28, 0.13), 6, 0.45, 1.45)
    cel, fino = _celulas(sorte, 15), _ruido(sorte, 16)
    tom = [sorte.uniform(-0.1, 0.1) for _ in range(15)]
    H = [[max(0.0, 1 - cel[y][x][1] / 6) + 0.1 * fino(x, y) for x in range(N)] for y in range(N)]
    B = [[0.4 + tom[cel[y][x][0]] + 0.25 * H[y][x] for x in range(N)] for y in range(N)]
    img = _sombrear(H, B, T, 1.4)
    for y in range(N):
        for x in range(N):
            if cel[y][x][2] < 0.8:
                img[y][x] = T[0]
    for _ in range(9):
        img[sorte.randrange(N)][sorte.randrange(N)] = (0.55, 0.55, 0.22)
    return img


def ferro(sorte):
    """O ferro batido: escuro, o veio do forjado no comprimento (v), as marcas do martelo em facetas, os furinhos; a
    ferrugem em placas descascando (o relevo) e escorrendo para baixo."""
    T = _tons((0.20, 0.20, 0.23), 5, 0.55, 1.45)
    R = _tons((0.40, 0.21, 0.11), 4, 0.6, 1.3)
    cel, fino, g = _celulas(sorte, 7), _ruido(sorte, 16), _ruido(sorte, 5)
    veio = [sorte.random() for _ in range(N)]
    tom = [sorte.uniform(-0.08, 0.08) for _ in range(7)]
    H = [[0.5 + 0.15 * veio[x] + (0.1 if cel[y][x][2] > 1.2 else -0.1) for x in range(N)] for y in range(N)]
    B = [[0.45 + tom[cel[y][x][0]] + 0.15 * (veio[x] - 0.5) + 0.05 * (sorte.random() - 0.5) for x in range(N)] for y in range(N)]
    _lascas(H, sorte, 6, (0.8, 1.3), 0.4)  # os furinhos
    ferrugem = [[g(x, y) + 0.12 * fino(x, y) > 0.84 for x in range(N)] for y in range(N)]
    for y in range(N):
        for x in range(N):
            if ferrugem[y][x]:
                H[y][x] += 0.2
    img = _sombrear(H, B, T, 1.0)
    for y in range(N):
        for x in range(N):
            if ferrugem[y][x]:
                img[y][x] = R[_quantiza(0.35 + 0.5 * fino(x, y) + 0.3 * (H[y][x] - H[(y + 1) % N][x]), 4)]
    for x in range(N):  # os escorridos: de baixo da placa de ferrugem, uns pixels para baixo
        for y in range(N):
            if ferrugem[y][x] and not ferrugem[(y + 1) % N][x] and sorte.random() < 0.4:
                for i in range(1, sorte.randint(2, 6)):
                    img[(y + i) % N][x] = R[0] if i > 2 else R[1]
    return img


def estatua(sorte, base=(0.35, 0.33, 0.40)):
    """A pedra das estátuas (14/dez, a pedido: igual à dos tijolos): a face de um bloco sem o rejunte, os mesmos 5 tons
    e o mesmo ruído calmo, com manchas grandes de tom (a pedra que envelheceu por partes) e umas rachaduras curtas.
    Nada de veios nem pintas soltas: era o que deixava o mármore granulado ao lado dos blocos."""
    T = _tons(base, 5)
    fino, grande = _ruido(sorte, 16), _ruido(sorte, 3)
    img = [[T[_quantiza(0.5 + 0.25 * (fino(x, y) - 0.5) + 0.2 * (grande(x, y) - 0.5) + 0.1 * (sorte.random() - 0.5), 5)]
            for x in range(N)] for y in range(N)]
    _rachaduras(img, sorte, 2, T[0], (3, 6))
    return img


def blocos(sorte, base=(0.35, 0.33, 0.40)):
    """Os blocos de pedra (o pilar, o mausoléu, a capela): 4 fileiras de 8 px (25 cm) por metro, os blocos de 16 px
    desencontrados, a borda de cima mais clara, o rejunte escuro com musgo em alguns pontos."""
    T = _tons(base, 5)
    M = _tons((0.24, 0.30, 0.13), 3, 0.7, 1.3)
    fino, m = _ruido(sorte, 16), _ruido(sorte, 5)
    img = [[None] * N for _ in range(N)]
    tom = {}
    for y in range(N):
        fileira = y // 8
        desloca = (fileira % 2) * 8 + sorte.choice((0, 0, 1))
        for x in range(N):
            bloco = ((x + desloca) % N) // 16
            k = tom.setdefault((fileira, bloco), sorte.uniform(-0.12, 0.12))  # cada bloco um pouco mais claro ou escuro
            v = 0.5 + k + 0.25 * (fino(x, y) - 0.5) + 0.1 * (sorte.random() - 0.5)
            yb, xb = y % 8, (x + desloca) % 16
            if yb == 1:
                v += 0.18  # a quina de cima pega luz
            if yb == 7 or yb == 6 and sorte.random() < 0.3:
                v -= 0.2
            c = T[_quantiza(v, 5)]
            if yb == 0 or xb == 0:  # o rejunte
                c = M[_quantiza(fino(x, y), 3)] if m(x, y) > 0.62 else T[0]
            img[y][x] = c
    _rachaduras(img, sorte, 2, T[0], (3, 7))
    return img


def telhas(sorte, base=(0.27, 0.26, 0.33)):
    """As telhas de ardósia: fileiras de 8 px (25 cm), cada telha com o seu tom; a borda de baixo de cada uma pega a luz
    (sobra por cima da de baixo) e faz sombra na fileira seguinte; quinas quebradas, uma rachadura, musgo só nas frestas."""
    T = _tons(base, 6, 0.5, 1.35)
    M = _tons((0.24, 0.30, 0.13), 4, 0.7, 1.35)
    fino, m = _ruido(sorte, 16), _ruido(sorte, 5)
    img = [[None] * N for _ in range(N)]
    tom, quebrada = {}, {}
    for y in range(N):
        fileira = y // 8
        desloca = (fileira % 2) * 4
        for x in range(N):
            telha = ((x + desloca) % N) // 8
            k = tom.setdefault((fileira, telha), sorte.uniform(-0.14, 0.14))
            canto = quebrada.setdefault((fileira, telha), sorte.choice((None, None, None, 'e', 'd')))
            yb, xb = y % 8, (x + desloca) % 8
            v = 0.42 + k + 0.18 * (fino(x, y) - 0.5) + yb * 0.025 + 0.05 * (sorte.random() - 0.5)
            if yb == 6:
                v += 0.22  # a borda de baixo, clara
            if yb == 0:
                v -= 0.3  # a sombra da fileira de cima
            if xb == 0:
                v -= 0.18  # a junta
            elif xb == 1:
                v += 0.08
            c = T[_quantiza(v, 6)]
            if yb == 7 or (canto == 'e' and xb <= 1 and yb >= 5) or (canto == 'd' and xb >= 6 and yb >= 5):
                c = T[0]  # a fresta e as quinas quebradas
                if m(x, y) > 0.6:
                    c = M[_quantiza(fino(x, y) + 0.2 * sorte.random(), 4)]
            img[y][x] = c
    _rachaduras(img, sorte, 1, T[0], (4, 7))
    return img


def cera(sorte):
    """A cera das velas: o creme, os escorridos em relevo (o lado esquerdo claro, o direito escuro, a gota na ponta)."""
    T = _tons((0.80, 0.73, 0.58), 5, 0.6, 1.15)
    fino = _ruido(sorte, 8)
    H = [[0.5 + 0.1 * fino(x, y) for x in range(N)] for y in range(N)]
    for _ in range(8):
        x, fim, larg = sorte.randrange(N), sorte.randrange(8, 26), sorte.choice((1, 2, 2))
        for y in range(fim + 2):
            for dx in range(larg + (1 if y >= fim else 0)):
                H[y][(x + dx) % N] += 0.3
    B = [[0.55 + 0.15 * (fino(x, y) - 0.5) for x in range(N)] for y in range(N)]
    return _sombrear(H, B, T, 1.1)


def pinho(sorte, base=(0.13, 0.19, 0.17)):
    """As agulhas do pinheiro: fileiras de tufos que caem (cada um com o alto claro e a ponta escura), os de baixo por
    cima dos de cima, os vãos fundos entre eles."""
    T = _tons(base, 6, 0.4, 1.55)
    fino = _ruido(sorte, 8)
    H = [[0.0] * N for _ in range(N)]
    B = [[0.25] * N for _ in range(N)]
    for fileira in range(6):
        cy = fileira * 32 / 6 + sorte.uniform(-1, 1)
        for k in range(4):
            cx = k * 8 + (fileira % 2) * 4 + sorte.uniform(-1.5, 1.5)
            tom = sorte.uniform(-0.1, 0.1)
            for dy in range(0, 8):
                meia = 4.5 - dy * 0.45  # o tufo: largo em cima, fino na ponta de baixo
                for dx in range(-5, 6):
                    if abs(dx) < meia:
                        x, y = int(cx + dx) % N, int(cy + dy) % N
                        H[y][x] = 1 - dy / 9 - 0.25 * (abs(dx) / meia) ** 2
                        B[y][x] = 0.45 + tom + 0.1 * fino(x, y) - dy * 0.02
    img = _sombrear(H, B, T, 1.3)
    for y in range(N):
        for x in range(N):
            if H[y][x] <= 0.01:
                img[y][x] = T[0]
    return img


def terra(sorte, base=(0.27, 0.20, 0.16)):
    """A terra revirada: torrões com o alto claro, as frestas escuras, as pedrinhas com brilho e sombra, uma raiz."""
    T = _tons(base, 6, 0.45, 1.4)
    P = _tons((0.36, 0.34, 0.40), 4, 0.6, 1.35)
    cel, fino = _celulas(sorte, 13), _ruido(sorte, 16)
    tom = [sorte.uniform(-0.1, 0.1) for _ in range(13)]
    H = [[max(0.0, 1 - cel[y][x][1] / 5.5) * 0.8 + 0.1 * fino(x, y) for x in range(N)] for y in range(N)]
    B = [[0.42 + tom[cel[y][x][0]] + 0.08 * (sorte.random() - 0.5) for x in range(N)] for y in range(N)]
    img = _sombrear(H, B, T, 1.3)
    for y in range(N):
        for x in range(N):
            if cel[y][x][2] < 0.7:
                img[y][x] = T[0]
    for _ in range(6):  # as pedrinhas
        cx, cy, r = sorte.randrange(N), sorte.randrange(N), sorte.uniform(1.0, 2.1)
        for dy in range(-3, 3):
            for dx in range(-3, 3):
                d = math.hypot(dx, dy)
                if d < r:
                    img[(cy + dy) % N][(cx + dx) % N] = P[3] if dy < -r / 3 else (P[0] if dy > r / 3 else P[2 if dx < 0 else 1])
        img[(cy + int(r) + 1) % N][cx] = T[0]
    x, y = sorte.randrange(N), sorte.randrange(N)  # a raiz: uma linha clara que anda, com sombra embaixo
    for _ in range(14):
        img[y % N][x % N] = (0.42, 0.33, 0.24)
        img[(y + 1) % N][x % N] = T[0]
        x += 1
        y += sorte.choice((-1, 0, 0, 1))
    return img


def madeira(sorte, base=(0.36, 0.25, 0.17)):
    """A madeira velha: quatro tábuas de 8 px (25 cm), cada uma com o seu tom e o veio que ondula; a borda esquerda clara,
    a fresta escura, um nó, uma emenda de través e os pregos."""
    T = _tons(base, 6, 0.45, 1.35)
    fino, onda = _ruido(sorte, 16), _ruido(sorte, 4)
    tom = [sorte.uniform(-0.12, 0.12) for _ in range(4)]
    emenda = [sorte.randrange(N) if sorte.random() < 0.5 else None for _ in range(4)]
    img = [[None] * N for _ in range(N)]
    for y in range(N):
        for x in range(N):
            t, xb = x // 8, x % 8
            veio = math.sin((x + 3 * onda(x, y)) * 2.3 + t)
            v = 0.45 + tom[t] + 0.12 * (fino(x, y) - 0.5) - (0.15 if veio > 0.75 else 0) + 0.05 * (sorte.random() - 0.5)
            if xb == 1:
                v += 0.18
            elif xb == 7:
                v -= 0.12
            c = T[_quantiza(v, 6)]
            if xb == 0:
                c = T[0]
            if emenda[t] is not None:
                if y == emenda[t]:
                    c = T[0]
                elif y == (emenda[t] + 1) % N:
                    c = T[4]
            img[y][x] = c
    for t in range(4):
        if emenda[t] is not None:  # os pregos dos dois lados da emenda
            for dy in (-2, 3):
                img[(emenda[t] + dy) % N][t * 8 + 4] = (0.55, 0.55, 0.58)
    cx, cy = sorte.randrange(N), sorte.randrange(N)
    for dy in range(-2, 3):
        for dx in range(-1, 2):
            if (cx + dx) % 8:
                img[(cy + dy) % N][(cx + dx) % N] = T[0] if abs(dy) == 2 or dx else T[2]
    return img


def marmore(sorte, base=(0.74, 0.72, 0.72)):
    """O mármore claro (o cordeiro): placas de tom quase igual, os veios cinza em relevo, as lascas, o encardido."""
    T = _tons(base, 6, 0.6, 1.18)
    cel, fino, suja = _celulas(sorte, 5), _ruido(sorte, 16), _ruido(sorte, 4)
    tom = [sorte.uniform(-0.06, 0.06) for _ in range(5)]
    H = [[0.7 + 0.1 * fino(x, y) for x in range(N)] for y in range(N)]
    _lascas(H, sorte, 3)
    B = [[0.55 + tom[cel[y][x][0]] - 0.2 * max(0, suja(x, y) - 0.6) for x in range(N)] for y in range(N)]
    img = _sombrear(H, B, T, 1.2)
    for _ in range(3):  # os veios: o escuro e o claro do lado, andando em diagonal
        x, y = sorte.randrange(N), sorte.randrange(N)
        for _ in range(sorte.randint(10, 20)):
            img[y % N][x % N] = T[2]
            if sorte.random() < 0.3:
                img[(y - 1) % N][x % N] = T[5]  # o brilho do lado, às vezes
            x += 1
            y += sorte.choice((-1, 0, 0, 0, 1))
    return img


def vidro_aceso(sorte):
    """O vidro do lampião aceso: o âmbar quente, mais claro no meio, com o ruído em pixel (o jogo faz brilhar)."""
    T = _tons((0.95, 0.62, 0.28), 5, 0.6, 1.15)
    fino = _ruido(sorte, 8)
    img = [[None] * N for _ in range(N)]
    for y in range(N):
        for x in range(N):
            meio = 1 - abs(x - N / 2 + 0.5) / (N / 2)  # 1 no meio, 0 na borda
            img[y][x] = T[_quantiza(0.55 * meio + 0.3 * fino(x, y) + 0.2 * sorte.random(), 5)]
    return img


def bronze(sorte):
    """O bronze do sino: o castanho dourado batido em facetas, o brilho nas bordas de cima, e a pátina verde que escorre
    em placas (o relevo)."""
    T = _tons((0.52, 0.36, 0.18), 6, 0.5, 1.45)
    P = _tons((0.30, 0.46, 0.38), 3, 0.75, 1.25)
    cel, fino, g = _celulas(sorte, 6), _ruido(sorte, 16), _ruido(sorte, 5)
    tom = [sorte.uniform(-0.08, 0.08) for _ in range(6)]
    H = [[0.5 + (0.12 if cel[y][x][2] > 1.1 else -0.05) + 0.06 * fino(x, y) for x in range(N)] for y in range(N)]
    B = [[0.5 + tom[cel[y][x][0]] + 0.06 * (sorte.random() - 0.5) for x in range(N)] for y in range(N)]
    _lascas(H, sorte, 3, (0.8, 1.4), 0.4)
    img = _sombrear(H, B, T, 1.3)
    patina = [[g(x, y) + 0.15 * fino(x, y) > 0.8 for x in range(N)] for y in range(N)]
    for y in range(N):
        for x in range(N):
            if patina[y][x]:
                img[y][x] = P[_quantiza(0.4 + 0.5 * fino(x, y), 3)]
    for x in range(N):  # a pátina escorre para baixo
        for y in range(N):
            if patina[y][x] and not patina[(y + 1) % N][x] and sorte.random() < 0.5:
                for i in range(1, sorte.randint(2, 7)):
                    img[(y + i) % N][x] = P[0]
    return img


def vitral(sorte):
    """O vitral aceso (a igreja; o jogo faz brilhar): os vidros em losango, cada um no seu tom de âmbar, laranja ou
    vermelho, mais claro no meio; os chumbos escuros entre eles (8 px), a grade que segue de um metro para o outro."""
    C = [_tons(c, 4, 0.6, 1.2) for c in ((0.95, 0.62, 0.25), (0.92, 0.45, 0.16), (0.98, 0.78, 0.38), (0.75, 0.28, 0.12))]
    chumbo = (0.08, 0.06, 0.06)
    fino = _ruido(sorte, 16)
    cor = {}
    img = [[None] * N for _ in range(N)]
    for y in range(N):
        for x in range(N):
            a, b = (x + y) % N, (x - y) % N  # os losangos: duas diagonais de 8 em 8
            if a % 8 == 0 or b % 8 == 0:
                img[y][x] = chumbo
                continue
            chave = (a // 8, b // 8)
            if chave not in cor:
                cor[chave] = sorte.choice((0, 0, 1, 1, 2, 3))
            meio = 1 - (abs(a % 8 - 4) + abs(b % 8 - 4)) / 8  # o claro no meio do vidro
            img[y][x] = C[cor[chave]][_quantiza(0.3 + 0.5 * meio + 0.25 * fino(x, y), 4)]
    return img


def ouro(sorte):
    """O ouro do crucifixo: o amarelo quente batido em facetas, o brilho claro nas bordas de cima, o arabesco gravado
    (a linha escura que serpenteia) e o escuro no fundo dos riscos."""
    T = _tons((0.86, 0.62, 0.20), 6, 0.45, 1.3)
    cel, fino = _celulas(sorte, 6), _ruido(sorte, 16)
    tom = [sorte.uniform(-0.07, 0.07) for _ in range(6)]
    H = [[0.6 + (0.1 if cel[y][x][2] > 1.1 else -0.05) for x in range(N)] for y in range(N)]
    for x in range(N):  # o arabesco: uma onda que dá a volta, gravada
        for fase in (0, N // 2):
            y = int(N / 2 + 6 * math.sin((x + fase) / N * math.tau * 2)) % N
            H[y][x] -= 0.35
            H[(y + 1) % N][x] -= 0.15
    B = [[0.55 + tom[cel[y][x][0]] + 0.1 * (fino(x, y) - 0.5) for x in range(N)] for y in range(N)]
    return _sombrear(H, B, T, 1.6)


def tecido(sorte, base=(0.46, 0.10, 0.11)):
    """O pano vermelho velho (os estandartes, o tapete, o forro do túmulo): a trama em xadrez fino, as dobras que caem
    (faixas claras e escuras na vertical), o desbotado em manchas e um fio puxado."""
    T = _tons(base, 6, 0.4, 1.35)
    fino, dobra, desbota = _ruido(sorte, 16), _ruido(sorte, 4), _ruido(sorte, 3)
    img = [[None] * N for _ in range(N)]
    for y in range(N):
        for x in range(N):
            trama = 0.03 if (x + y) % 2 else -0.02
            d = math.sin(x / N * math.tau * 3 + 2 * dobra(x, y))
            v = 0.5 + trama + 0.22 * d + 0.25 * max(0, desbota(x, y) - 0.6) + 0.08 * (fino(x, y) - 0.5)
            img[y][x] = T[_quantiza(v, 6)]
    x = sorte.randrange(N)
    for y in range(sorte.randrange(N), sorte.randrange(N) + 10):  # o fio puxado
        img[y % N][x] = T[0]
    return img


def folhas(sorte):
    """As folhas dos arbustos e da cerca viva (o amarelo-esverdeado das referências): umas 90 folhas pontudas por cima de
    um fundo escuro (o vão entre elas), as de baixo mais escuras e as de cima claras; cada folha mais clara na ponta e do
    lado de cima, com a nervura escura no meio. Dá a volta sem costura."""
    T = _tons((0.30, 0.38, 0.13), 7, 0.5, 1.3)
    fundo = _ruido(sorte, 8)
    img = [[T[1] if fundo(x, y) < 0.55 else T[2] for x in range(N)] for y in range(N)]
    dirs = ((1, -1), (-1, -1), (1, 1), (-1, 1), (0, -1), (1, 0))
    for i in range(110):
        cx, cy = sorte.randrange(N), sorte.randrange(N)
        dx, dy = sorte.choice(dirs)
        comp = sorte.randint(4, 6)
        base = 2 + int(3 * i / 110) + sorte.choice((0, 0, 1))  # as de cima (pintadas por último) mais claras
        for k in range(comp):
            larg = 1 if k in (0, comp - 1) else 2 if comp > 4 and k in (1, comp - 2) else 2
            px, py = cx + dx * k, cy + dy * k
            for w in range(-larg + 1, larg):
                qx, qy = (px - dy * w) % N, (py + dx * w) % N
                tom = base + (1 if k > comp / 2 else 0) + (1 if w < 0 else 0)
                img[qy][qx] = T[min(6, tom)]
            img[py % N][px % N] = T[max(0, base - 1)] if 0 < k < comp - 1 else img[py % N][px % N]  # a nervura
    return img


def agua(sorte):
    """A água parada do chafariz: o azul-esverdeado escuro, as ondinhas em faixas que dão a volta, o brilho da lua em
    pontos claros."""
    T = _tons((0.15, 0.27, 0.34), 6, 0.45, 1.6)
    fino, onda = _ruido(sorte, 16), _ruido(sorte, 4)
    img = [[None] * N for _ in range(N)]
    for y in range(N):
        for x in range(N):
            v = 0.4 + 0.22 * math.sin((y + 4 * onda(x, y)) / N * math.tau * 4) + 0.15 * (fino(x, y) - 0.5)
            img[y][x] = T[_quantiza(v, 6)]
    for _ in range(14):
        x, y = sorte.randrange(N), sorte.randrange(N)
        img[y][x] = T[5]
        img[y][(x + 1) % N] = T[4]
    return img



def penas(sorte):
    """As penas do corvo do cenário (12/dez): o preto com o brilho roxo e azul das referências. Penas compridas e
    assentadas, quase todas para baixo, cada uma com a beirada de um lado mais clara (o brilho) e a raque escura no meio;
    as de cima (pintadas por último) mais claras. Dá a volta sem costura."""
    T = _tons((0.11, 0.09, 0.17), 6, 0.45, 2.1)
    fundo = _ruido(sorte, 8)
    img = [[T[0] if fundo(x, y) < 0.5 else T[1] for x in range(N)] for y in range(N)]
    for i in range(60):
        cx, cy = sorte.randrange(N), sorte.randrange(N)
        comp = sorte.randint(6, 10)
        dx = sorte.choice((-1, 0, 0, 1))
        base = 1 + int(2 * i / 60) + sorte.choice((0, 0, 1))
        for k in range(comp):
            px, py = (cx + (dx * k) // 3) % N, (cy + k) % N
            for w in (-1, 0, 1):
                img[py][(px + w) % N] = T[min(5, base + (1 if w == 1 else 0) + (1 if k < comp // 3 else 0))]
            img[py][px] = T[max(0, base - 1)]  # a raque
    return img


def folhas_flores(sorte):
    """As folhas com as florezinhas brancas (14/dez: eram 3D no arbusto com flores): as folhas e, por cima, umas cinco
    flores em cruz de pixels, a pétala clara em cima e o miolo dourado. Dá a volta sem costura."""
    img = folhas(sorte)
    P = _tons((0.74, 0.72, 0.72), 4, 0.7, 1.2)
    ouro = (0.86, 0.62, 0.20)
    for _ in range(5):
        cx, cy = sorte.randrange(N), sorte.randrange(N)
        for dx, dy, c in ((0, -1, P[3]), (-1, 0, P[2]), (1, 0, P[2]), (0, 1, P[1]), (-1, -1, P[2]), (1, 1, P[0])):
            img[(cy + dy) % N][(cx + dx) % N] = c
        img[cy % N][cx % N] = ouro
        img[(cy + 2) % N][cx % N] = (0.12, 0.14, 0.06)  # a sombra embaixo
    return img


NOVAS = {
    'pedra-lapide': lambda s: pedra(s),
    'pedra-musgo': lambda s: pedra(s, musgo=0.55),
    'casca': casca,
    'musgo': musgo,
    'ferro': ferro,
    'vidro-aceso': vidro_aceso,
    'blocos-pedra': blocos,
    'telhas': telhas,
    'cera': cera,
    'pinho': pinho,
    'terra': terra,
    'madeira': madeira,
    'marmore': marmore,
    'bronze': bronze,
    'vitral': vitral,
    'ouro': ouro,
    'tecido': tecido,
    'folhas': folhas,
    'agua': agua,
    'penas': penas,
    'folhas-flores': folhas_flores,
    'pedra-estatua': estatua,  # 14/dez, a pedido: as estátuas na pedra dos tijolos
}


def gravar(nome, img, pasta):
    im = bpy.data.images.new(nome, N, N, alpha=False)
    px = []
    for y in range(N - 1, -1, -1):  # o Blender começa embaixo
        for c in img[y]:
            px += [c[0], c[1], c[2], 1.0]
    im.pixels = px
    im.filepath_raw = os.path.join(pasta, nome + '.png')
    im.file_format = 'PNG'
    im.save()


def pintar_todas(pasta):
    os.makedirs(pasta, exist_ok=True)
    for i, (nome, f) in enumerate(NOVAS.items()):
        gravar(nome, f(random.Random(100 + i)), pasta)
