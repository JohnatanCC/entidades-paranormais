# Os objetos low poly do cemitério (11/dez): as lápides, as cruzes e a árvore seca, com os mesmos nomes e
# tamanhos dos do Blockbench (modelos/cemiterio/), para o protótipo trocar um pelo outro.
# Rodar (sem abrir a janela do Blender), na pasta do projeto:
#   blender -b --factory-startup -P tools/blender/cemiterio.py -- <pasta das fotos>
# Grava modelos/lowpoly/<nome>.glb e, se der a pasta, as fotos de cada um (<nome>.png) e a do grupo (grupo.png).
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from estilo import Modelo, atlas, estampa, exportar, no_pixel, triangulos  # noqa: E402
import texturas  # noqa: E402

RAIZ = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
SAIDA = os.path.join(RAIZ, 'modelos', 'lowpoly')


# ---- as lápides e as cruzes (14/dez, o celular: são muitas cópias): blocos retos, sem as facetas (cada caixa facetada
# tinha 48 triângulos; a reta, 12) e sem as faces que encostam no chão ou noutra peça; o "torto" e as lascas continuam
# dando a pedra irregular. O relevo fino (a inscrição, a moldura) vira estampa pintada na frente.
def _pedra(m, fam, centro, tam, giro=(0, 0, 0), torto=0.0, chao=True):
    """Um bloco de pedra reto (sem a face de baixo, se assenta no chão ou noutro bloco)."""
    v = m.caixa(fam, centro, tam, giro=giro, chanfro=0, torto=torto)
    if chao:
        m.tirar(v, (0, 0, -1))
    return v


def _pinta_lapide(nome, linhas, painel=None, semente=191):
    """A frente de uma lápide: a pedra e o entalhe (as linhas da inscrição, a moldura)."""
    def pintar():
        img = texturas.pedra(random.Random(semente))
        T = texturas._tons((0.35, 0.33, 0.40), 6, 0.62, 1.28)
        _entalhe(img, nome, linhas, T, painel=painel)
        return img
    return pintar


def _inscricao(x0, x1, z, sorte):
    """Uma linha de letras entalhadas: tracinhos com falhas (as palavras)."""
    out, x = [], x0
    while x < x1:
        fim = min(x1, x + sorte.uniform(0.05, 0.13))
        out.append([(x, z), (fim, z)])
        x = fim + 0.03
    return out


_s = random.Random(5)
estampa('lapide-reta', cel=(3, 3), tam=(1, 1), u=(-0.36, 0.36), v=(0.15, 0.93), pintar=_pinta_lapide(
    'lapide-reta', [[(-0.04, 0.815), (0.04, 0.815)], [(0, 0.73), (0, 0.86)]]  # a cruzinha
    + _inscricao(-0.24, 0.16, 0.66, _s) + _inscricao(-0.19, 0.1, 0.57, _s) + _inscricao(-0.14, 0.06, 0.49, _s)))


def lapide_reta():
    """14/dez: 264 -> uns 60 triângulos; as duas linhas da inscrição pintadas (eram relevo)."""
    m = Modelo('lapide-reta', semente=3)
    m.cortar = False
    base = _pedra(m, 'pedra', (0, 0, 0.08), (0.88, 0.40, 0.16), torto=0.018)  # a base
    m.lascar(base, (-0.44, -0.2, 0.16), 0.07)  # a quina da frente lascada
    _pedra(m, 'pedra-musgo', (0.24, -0.03, 0.165), (0.32, 0.36, 0.05), giro=(0, 0, 8), torto=0.012)  # o musgo na base
    corpo = _pedra(m, 'pedra', (0, 0, 0.54), (0.70, 0.19, 0.78), giro=(0, 1.5, 0), torto=0.018)  # o corpo, um pouco torto
    m.lascar(corpo, (-0.35, -0.1, 0.4), 0.05)  # e a beirada do corpo
    m.estampar(corpo, 'lapide-reta', (1, 0, 0), (0, -1, 0))
    _pedra(m, 'pedra', (0.012, 0, 0.965), (0.80, 0.26, 0.10), giro=(0, 1.5, 0), torto=0.007, chao=False)  # a cornija
    _pedra(m, 'pedra', (0.016, 0, 1.04), (0.62, 0.19, 0.08), giro=(0, 1.5, 0), torto=0.005)  # o topo
    return m


def cruz():
    """14/dez: 288 -> uns 60 triângulos."""
    m = Modelo('cruz', semente=5)
    m.cortar = False
    _pedra(m, 'pedra', (0, 0, 0.065), (0.76, 0.56, 0.13), torto=0.018)  # o degrau de baixo
    _pedra(m, 'pedra', (0, 0, 0.19), (0.50, 0.38, 0.13), torto=0.015)  # o de cima
    _pedra(m, 'pedra-musgo', (-0.2, 0.12, 0.14), (0.28, 0.25, 0.05), giro=(0, 0, -12), torto=0.012)
    haste = _pedra(m, 'pedra', (0, 0, 0.89), (0.16, 0.14, 1.28), giro=(0, -2, 0), torto=0.012)  # a haste
    m.lascar(haste, (0.08, -0.07, 1.52), 0.04)
    _pedra(m, 'pedra', (-0.01, 0, 1.14), (0.64, 0.15, 0.16), giro=(0, -2, 0), torto=0.012, chao=False)  # o braço
    _pedra(m, 'pedra-musgo', (0.0, -0.01, 1.54), (0.18, 0.16, 0.035), torto=0.006)  # o musgo no alto
    return m


def _galho(m, ini, dire, comp, r, nivel, partes, fino=0.008):
    """Um galho contínuo de `partes` trechos que entortam e afinam; na ponta, se ainda tiver nível, galhos menores.
    14/dez (o celular): sem tampas (a ponta some no fino, a junta fica dentro do galho de baixo), 4 lados no grosso e 3
    no fino, a ponta de um trecho só e metade dos raminhos do meio (a árvore seca: 1230 -> uns 500 triângulos)."""
    s = m.sorte
    if nivel == 0:
        partes = 1
    p = Vector(ini)
    d = Vector(dire).normalized()
    pts, raios = [p.copy()], [r]
    passo = comp / partes
    for i in range(partes):
        d = (d + Vector((s.uniform(-0.3, 0.3), s.uniform(-0.3, 0.3), s.uniform(-0.05, 0.2)))).normalized()
        p = p + d * passo
        pts.append(p.copy())
        raios.append(r * (1 - 0.45 * (i + 1) / partes))
    acaba = nivel == 0
    if acaba:
        raios[-1] = fino  # a ponta fina
    m.tubo('casca', pts, raios, lados=4 if r > 0.07 else 3, torto=r * 0.06, tampa=False)
    # galhos finos saindo do meio
    if nivel >= 1 and partes >= 2:
        for k in range(1, partes):
            if s.random() < 0.25:
                lado = Vector((-d.y, d.x, 0)).normalized() * (1 if s.random() < 0.5 else -1)
                _galho(m, pts[k], d * 0.3 + lado + Vector((0, 0, 0.6)), comp * 0.35, raios[k] * 0.45, 0, 2, fino)
    if not acaba:
        n = 2 if nivel == 1 else 3
        for k in range(n):
            a = (k / n) * math.tau + s.uniform(0, 1.2)
            abre = 0.6 + nivel * 0.12
            nd = (d + Vector((math.cos(a), math.sin(a), 0)) * abre).normalized()
            _galho(m, p - d * 0.05, nd, comp * s.uniform(0.6, 0.78), raios[-1] * 0.95, nivel - 1, 3 if nivel > 1 else 2, fino)


def _raizes(m, n, alto, raio, longe):
    s = m.sorte
    for k in range(n):
        a = k / n * math.tau + s.uniform(-0.3, 0.3)
        fora = Vector((math.cos(a), math.sin(a), 0))
        ponta = fora * s.uniform(longe * 0.7, longe) + Vector((0, 0, -0.06))
        m.tubo('casca', [Vector((0, 0, alto)), fora * longe * 0.38 + Vector((0, 0, alto * 0.3)), ponta], [raio, raio * 0.6, 0.02],
               lados=3, torto=0.008, tampa=False)


def arvore_seca():
    m = Modelo('arvore-seca', semente=11)
    # o tronco: sobe torto até uns 2,6 m e abre em três
    _galho(m, (0, 0, -0.1), (0.08, 0.05, 1), 2.7, 0.30, 3, 4)
    # as raízes: tubos que saem do pé e entram no chão
    _raizes(m, 5, 0.4, 0.15, 0.85)
    return m


def arvore_grande():
    """A árvore grande e morta (8,9 m), a nordeste da praça: o tronco grosso inclinado, a copa larga de galhos secos, o
    oco escuro no tronco e as raízes grossas."""
    m = Modelo('arvore-grande', semente=61)
    _galho(m, (0, 0, -0.15), (-0.12, -0.12, 1), 3.4, 0.55, 3, 4, fino=0.015)
    _galho(m, (0.05, 0.02, 1.6), (0.9, 0.3, 0.55), 2.2, 0.2, 1, 3, fino=0.012)  # o galho baixo
    _raizes(m, 7, 0.7, 0.3, 1.6)
    oco = m.arco(7, 0, 1.05, 0.17, 0.32, 0, math.tau)[:-1]  # o oco: uma placa escura no tronco, de frente
    m.perfil('ferro', oco, -0.55, -0.5)
    return m


def toco():
    """O toco (1 m): o tronco cortado, as farpas em cima, as raízes."""
    m = Modelo('toco', semente=63)
    m.tubo('casca', [Vector((0, 0, -0.05)), Vector((0.03, 0, 0.45)), Vector((0.02, 0.02, 0.78))], [0.33, 0.29, 0.27], lados=6, torto=0.02)
    for k in range(5):  # as farpas: pontas da madeira quebrada
        a = k / 5 * math.tau + m.sorte.uniform(-0.4, 0.4)
        base = Vector((math.cos(a) * 0.17, math.sin(a) * 0.17, 0.74))
        m.tubo('madeira', [base, base + Vector((m.sorte.uniform(-0.05, 0.05), m.sorte.uniform(-0.05, 0.05), m.sorte.uniform(0.12, 0.3)))],
               [0.09, 0.006], lados=4)
    _raizes(m, 4, 0.3, 0.13, 0.7)
    return m


def pinheiro():
    """O pinheiro (7,5 m; são 70 em volta: poucos triângulos): o tronco e cinco andares de copa em cone, tortos.
    13/dez (o celular): 464 -> 70 triângulos: sem a grade do mundo (fica longe, atrás da cerca: os pixels maiores não
    aparecem) e sem as tampas dos cones (ninguém passa por baixo)."""
    m = Modelo('pinheiro', semente=65)
    m.cortar = False
    m.tubo('casca', [Vector((0, 0, 0)), Vector((0, 0, 2.2))], [0.17, 0.13], lados=5, tampa=False)
    for i, (z0, z1, r) in enumerate(((1.0, 2.5, 1.45), (2.0, 3.6, 1.22), (3.0, 4.6, 1.0), (4.0, 5.6, 0.78), (5.0, 7.5, 0.58))):
        m.tubo('pinho', [Vector((0, 0, z0)), Vector((0, 0, z1))], [r, 0.03], lados=7, fase=i * 0.45, torto=0.06, tampa=False)
    return m


def cova_aberta():
    """A cova aberta (1,6 x 2,6 m): o fundo escuro, as bordas de terra revirada e as pedras."""
    m = Modelo('cova-aberta', semente=67)
    m.caixa('ferro', (0, 0, 0.02), (1.0, 2.06, 0.04), chanfro=0)  # o fundo, escuro
    for (cx, cy, lx, ly, h) in ((-0.66, 0, 0.32, 2.44, 0.19), (0.66, 0, 0.32, 2.44, 0.16), (0, 1.16, 1.62, 0.26, 0.19), (0, -1.16, 1.62, 0.26, 0.13)):
        m.caixa('terra', (cx, cy, h / 2), (lx, ly, h), facetas=1, torto=0.04)
    for (x, y, g) in ((-0.82, 0.62, 0), (0.75, -0.38, 30), (-0.56, -1.25, 60), (0.62, 1.19, 90)):
        m.caixa('pedra', (x, y, 0.15), (0.2, 0.16, 0.13), giro=(0, 0, g), facetas=1, torto=0.02)
    return m


def monte_terra():
    """O monte de terra (1 m) ao lado da cova: quatro camadas tortas e uma pedra."""
    m = Modelo('monte-terra', semente=69)
    for (cx, cy, z, lx, ly, h, g) in ((0, 0, 0.15, 1.88, 1.38, 0.31, 0), (0.06, -0.03, 0.45, 1.44, 1.06, 0.3, 15),
                                     (-0.09, -0.06, 0.71, 0.94, 0.69, 0.27, -10), (0.06, 0, 0.93, 0.44, 0.38, 0.2, 0)):
        m.caixa('terra', (cx, cy, z), (lx, ly, h), giro=(0, 0, g), facetas=1, torto=0.06)
    m.caixa('pedra', (0.7, -0.4, 0.33), (0.18, 0.15, 0.14), giro=(0, 0, 25), facetas=1, torto=0.02)
    return m


def caixao():
    """O caixão de madeira (2 m), de seis lados: o corpo, a tampa, a cruz e as argolas."""
    m = Modelo('caixao', semente=71)
    contorno = [(-0.21, -0.88), (0.21, -0.88), (0.33, 0.6), (0.2, 1.08), (-0.2, 1.08), (-0.33, 0.6)]  # visto de cima (x, frente)
    m.perfil('madeira', contorno, 0.0, 0.5, giro=(90, 0, 0), torto=0.006)
    m.perfil('madeira', [(x * 1.06, z * 1.02) for x, z in contorno], 0.5, 0.56, giro=(90, 0, 0), torto=0.004)
    m.caixa('ferro', (0, -0.31, 0.575), (0.05, 0.62, 0.03), chanfro=0)  # a cruz
    m.caixa('ferro', (0, -0.44, 0.575), (0.36, 0.05, 0.03), chanfro=0)
    for s in (-1, 1):
        argola = m.arco(6, -0.12, 0.25, 0.06, 0.06, 0, math.tau)
        m.tubo('ferro', [Vector((s * 0.33, x, z)) for x, z in argola], [0.012] * len(argola), lados=3, tampa=False)
    return m


def pa():
    """A pá fincada (1,4 m): a lâmina de ferro, o cabo de madeira e a pega, inclinados 8 graus."""
    m = Modelo('pa', semente=73)
    gx = -8
    m.perfil('ferro', [(-0.14, 0.04), (0.14, 0.04), (0.13, 0.3), (0.03, 0.36), (-0.03, 0.36), (-0.13, 0.3)], -0.012, 0.012,
             giro=(gx, 0, 0), torto=0.004)
    m.tubo('madeira', [Vector((0, 0, 0.32)), Vector((0, 0, 1.36))], [0.025, 0.022], lados=5)
    m.caixa('madeira', (0, 0, 1.38), (0.22, 0.05, 0.06), chanfro=0)
    for v in m.bm.verts:  # tudo inclinado para trás, como fincada
        v.co = Vector((v.co.x, v.co.y + v.co.z * math.sin(math.radians(-gx)) * 0.5, v.co.z))
    return m


def picareta():
    """A picareta encostada (1,4 m): o cabo e a cabeça curva de ferro com as duas pontas."""
    m = Modelo('picareta', semente=75)
    topo = Vector((0, -0.2, 1.06))
    m.tubo('madeira', [Vector((0, 0.02, 0)), topo + Vector((0, 0, 0.06))], [0.03, 0.028], lados=5)
    cabeca = [topo + Vector((0, 0.32 * math.sin(a), 0.32 * math.cos(a) - 0.25)) for a in (-1.25, -0.6, 0, 0.6, 1.25)]
    m.tubo('ferro', cabeca, [0.008, 0.035, 0.045, 0.035, 0.008], lados=4)
    return m


_ARCO_MOLDURA = [(-0.25, 0.22)] + [(0.25 * math.cos(t), 0.97 + 0.12 * math.sin(t)) for t in (math.pi - k / 8 * math.pi for k in range(9))] + [(0.25, 0.22)]
estampa('lapide-arredondada', cel=(4, 3), tam=(1, 1), u=(-0.36, 0.36), v=(0.19, 1.16), pintar=_pinta_lapide(
    'lapide-arredondada', [_ARCO_MOLDURA] + _inscricao(-0.15, 0.15, 0.78, _s) + _inscricao(-0.12, 0.1, 0.7, _s), semente=193))


def lapide_arredondada():
    """14/dez: 300 -> uns 60 triângulos; a moldura em relevo pintada (era 3D)."""
    m = Modelo('lapide-arredondada', semente=21)
    m.cortar = False
    base = _pedra(m, 'pedra', (0, 0, 0.095), (0.82, 0.38, 0.19), torto=0.016)
    m.lascar(base, (0.41, -0.19, 0.19), 0.06)
    topo = m.arco(7, 0, 0.98, 0.31, 0.18, 0, math.pi)
    corpo = m.perfil('pedra', [(-0.31, 0.19), (0.31, 0.19)] + topo, -0.08, 0.08, torto=0.012)
    m.tirar(corpo, (0, 0, -1))
    m.lascar(corpo, (-0.29, -0.08, 1.05), 0.05)
    m.estampar(corpo, 'lapide-arredondada', (1, 0, 0), (0, -1, 0))
    _pedra(m, 'pedra-musgo', (-0.18, -0.02, 0.2), (0.36, 0.34, 0.04), giro=(0, 0, -6), torto=0.012)
    return m


def lapide_quebrada():
    """14/dez: 200 -> uns 80 triângulos."""
    m = Modelo('lapide-quebrada', semente=23)
    m.cortar = False
    _pedra(m, 'pedra', (0, 0, 0.08), (0.82, 0.38, 0.16), torto=0.016)
    # o que sobrou de pé: o topo partido em dentes
    dentes = [(-0.31, 0.16), (0.31, 0.16), (0.31, 0.33), (0.24, 0.39), (0.18, 0.35), (0.09, 0.5), (0.03, 0.46),
              (-0.05, 0.6), (-0.11, 0.55), (-0.19, 0.72), (-0.26, 0.64), (-0.31, 0.68)]
    m.tirar(m.perfil('pedra', dentes, -0.08, 0.08, torto=0.01), (0, 0, -1))
    # os cacos no chão, na frente
    _pedra(m, 'pedra', (0.3, -0.31, 0.045), (0.28, 0.19, 0.07), giro=(4, 6, 25), torto=0.012)
    _pedra(m, 'pedra', (-0.18, -0.3, 0.03), (0.14, 0.1, 0.05), giro=(0, -8, -30), torto=0.01)
    _pedra(m, 'pedra-musgo', (0.05, 0.02, 0.165), (0.5, 0.3, 0.03), torto=0.01)
    return m


def lapide_bruta():
    """14/dez: 192 -> uns 50 triângulos (a pedra bem torta já dá o bruto)."""
    m = Modelo('lapide-bruta', semente=25)
    m.cortar = False
    _pedra(m, 'pedra-musgo', (0, 0, 0.065), (0.76, 0.38, 0.13), torto=0.022)
    corpo = _pedra(m, 'pedra', (0, 0, 0.5), (0.6, 0.22, 0.76), giro=(0, -3, 0), torto=0.035)  # a pedra bruta, bem torta
    m.lascar(corpo, (0.3, -0.11, 0.86), 0.09)
    _pedra(m, 'pedra', (-0.035, 0, 0.92), (0.47, 0.18, 0.16), giro=(0, 8, 0), torto=0.025)
    _pedra(m, 'pedra', (0.12, 0, 1.0), (0.19, 0.18, 0.12), giro=(0, -12, 0), torto=0.02)  # a lasca do alto
    return m


def lapide_corvo():
    """14/dez: 288 -> uns 90 triângulos."""
    m = Modelo('lapide-corvo', semente=27)
    m.cortar = False
    _pedra(m, 'pedra', (0, 0, 0.095), (0.82, 0.38, 0.19), torto=0.016)
    corpo = _pedra(m, 'pedra', (0, 0, 0.66), (0.62, 0.18, 0.94), torto=0.016)
    m.lascar(corpo, (-0.31, -0.09, 0.3), 0.05)
    _pedra(m, 'pedra', (0, 0, 1.175), (0.44, 0.18, 0.09), torto=0.01)
    # o corvo de ferro pousado no alto, olhando para a frente (-y)
    _pedra(m, 'ferro', (0, 0.03, 1.33), (0.18, 0.32, 0.2), giro=(-15, 0, 0), torto=0.012)
    _pedra(m, 'ferro', (0, -0.12, 1.48), (0.15, 0.15, 0.15), torto=0.01, chao=False)
    m.tubo('ferro', [Vector((0, -0.19, 1.47)), Vector((0, -0.33, 1.45))], [0.035, 0.004], lados=3, tampa=False)  # o bico
    m.caixa('ferro', (0, 0.25, 1.28), (0.15, 0.25, 0.05), giro=(20, 0, 0), torto=0.008, chanfro=0)  # a cauda
    for s in (-1, 1):  # as asas fechadas
        m.caixa('ferro', (s * 0.1, 0.05, 1.33), (0.03, 0.28, 0.15), giro=(-15, 0, s * 6), torto=0.006, chanfro=0)
    return m


def lapide_cordeiro():
    """14/dez: 312 -> uns 90 triângulos."""
    m = Modelo('lapide-cordeiro', semente=29)
    m.cortar = False
    _pedra(m, 'pedra', (0, 0, 0.08), (0.82, 0.44, 0.16), torto=0.016)
    _pedra(m, 'pedra', (0, 0, 0.44), (0.62, 0.28, 0.56), torto=0.014)
    _pedra(m, 'pedra', (0, 0, 0.75), (0.68, 0.34, 0.06), torto=0.008, chao=False)
    # o cordeiro de mármore deitado em cima, a cabeça para a frente (-y)
    _pedra(m, 'marmore', (0, 0.02, 0.875), (0.28, 0.4, 0.19), torto=0.02)
    _pedra(m, 'marmore', (0, -0.22, 0.95), (0.15, 0.17, 0.15), giro=(10, 0, 0), torto=0.01, chao=False)
    for s in (-1, 1):
        m.caixa('marmore', (s * 0.1, -0.2, 1.03), (0.08, 0.04, 0.04), giro=(0, s * 20, 0), torto=0.004, chanfro=0)  # as orelhas
    _pedra(m, 'pedra-musgo', (0.2, 0.05, 0.17), (0.3, 0.34, 0.03), torto=0.01)
    return m


def cruz_celtica():
    """14/dez: 336 -> uns 110 triângulos; o anel de 3 lados (ele faz o contorno: fica 3D)."""
    m = Modelo('cruz-celtica', semente=31)
    m.cortar = False
    _pedra(m, 'pedra', (0, 0, 0.095), (0.62, 0.5, 0.19), torto=0.016)
    _pedra(m, 'pedra', (0, 0, 0.315), (0.38, 0.32, 0.25), torto=0.014)
    haste = _pedra(m, 'pedra', (0, 0, 1.125), (0.18, 0.16, 1.37), torto=0.012)
    m.lascar(haste, (0.09, -0.08, 1.8), 0.04)
    _pedra(m, 'pedra', (0, 0, 1.345), (0.82, 0.16, 0.19), torto=0.012, chao=False)
    # o anel em volta do cruzamento
    anel = m.arco(9, 0, 1.345, 0.27, 0.27, 0, math.tau)
    m.tubo('pedra', [Vector((x, 0, z)) for x, z in anel], [0.045] * len(anel), lados=3, fase=math.pi / 2, torto=0.004, tampa=False)
    _pedra(m, 'pedra-musgo', (0.12, 0.1, 0.2), (0.34, 0.28, 0.04), torto=0.01)
    return m


def cruz_caida():
    """14/dez: 228 -> uns 70 triângulos."""
    m = Modelo('cruz-caida', semente=33)
    m.cortar = False
    _pedra(m, 'pedra', (0, 0, 0.095), (0.44, 0.44, 0.19), torto=0.014)
    toco = _pedra(m, 'pedra', (0, 0, 0.3), (0.18, 0.18, 0.22), torto=0.012)  # o toco que ficou de pé
    m.lascar(toco, (0.09, -0.09, 0.41), 0.05)
    # a cruz tombada para a frente (-y), apoiada no chão
    _pedra(m, 'pedra', (0.12, -0.75, 0.1), (0.18, 1.2, 0.17), giro=(3, 0, 4), torto=0.012)
    _pedra(m, 'pedra', (0.1, -0.98, 0.1), (0.72, 0.18, 0.17), giro=(3, 0, -4), torto=0.012)
    _pedra(m, 'pedra', (-0.32, -0.25, 0.03), (0.16, 0.12, 0.06), giro=(0, 0, 30), torto=0.008)  # os cacos
    _pedra(m, 'pedra', (0.37, 0.2, 0.025), (0.13, 0.1, 0.05), giro=(0, 0, -20), torto=0.008)
    _pedra(m, 'musgo', (0.1, -0.6, 0.19), (0.16, 0.4, 0.02), torto=0.006)
    return m


def cruz_madeira():
    """14/dez: 156 -> uns 40 triângulos."""
    m = Modelo('cruz-madeira', semente=35)
    m.cortar = False
    _pedra(m, 'madeira', (0, 0, 0.47), (0.12, 0.1, 0.94), giro=(0, 4, 0), torto=0.008)
    m.caixa('madeira', (0.03, 0, 0.69), (0.56, 0.1, 0.12), giro=(0, -6, 0), torto=0.008, chanfro=0)
    m.caixa('ferro', (0.03, -0.06, 0.7), (0.04, 0.03, 0.04), torto=0.003, chanfro=0)  # o prego
    _pedra(m, 'terra', (0, 0, 0.02), (0.3, 0.28, 0.06), torto=0.02)  # a terra mexida no pé
    return m


# ---- a cerca (a referência: os pilares de blocos de pedra com a moldura gótica e o topo em pirâmide; a grade de lanças
# com ferrugem sobre a mureta; o portão de duas folhas com o arco, os arabescos, as argolas e a cruz celta)
PONTA = math.pi / 4  # a fase que alinha uma pirâmide de 4 lados com as caixas


def _pilar(m):
    """O corpo do pilar (até 1,91 m): a base, os blocos, a moldura gótica na frente (-y), o capitel e o topo.
    13/dez (o celular; são 38): 510 -> uns 160 triângulos. Blocos retos: sem a grade do mundo (o corpo em dois blocos de
    0,75 m, que cabem na célula da textura), sem as facetas e sem as faces escondidas (embaixo e onde um encosta no outro)."""
    m.cortar = False
    m.tirar(m.caixa('blocos', (0, 0, 0.095), (0.76, 0.76, 0.19), torto=0.008, chanfro=0), (0, 0, -1))
    m.tirar(m.caixa('pedra-musgo', (0.16, -0.12, 0.2), (0.4, 0.46, 0.03), torto=0.008, chanfro=0), (0, 0, -1))
    for z in (0.565, 1.315):
        m.tirar(m.caixa('blocos', (0, 0, z), (0.56, 0.56, 0.75), chanfro=0), (0, 0, 1), (0, 0, -1))
    # a moldura em arco ogival e o fundo liso dela
    ogiva = [(-0.15, 0.6), (-0.15, 1.18), (-0.12, 1.32), (-0.06, 1.42), (0, 1.47), (0.06, 1.42), (0.12, 1.32), (0.15, 1.18), (0.15, 0.6)]
    m.perfil('pedra', list(reversed(ogiva)), -0.29, -0.275, torto=0.003)
    m.tubo('pedra', [Vector((x, -0.3, z)) for x, z in ogiva], [0.028] * len(ogiva), lados=3, torto=0.003, tampa=False)
    m.caixa('pedra', (0, -0.3, 0.57), (0.38, 0.08, 0.05), torto=0.004, chanfro=0)  # o peitoril
    m.caixa('pedra', (0, 0, 1.75), (0.68, 0.68, 0.12), torto=0.006, chanfro=0)  # o capitel
    m.tirar(m.caixa('pedra', (0, 0, 1.86), (0.5, 0.5, 0.1), torto=0.004, chanfro=0), (0, 0, -1))  # o topo


def pilar():
    m = Modelo('pilar', semente=41)
    _pilar(m)
    m.tubo('pedra', [Vector((0, 0, 1.91)), Vector((0, 0, 2.28))], [0.2, 0.012], lados=4, fase=PONTA, torto=0.004, tampa=False)  # a pirâmide
    return m


def pilar_lampiao():
    m = Modelo('pilar-lampiao', semente=43)
    _pilar(m)
    # o lampião de ferro em cima: o pé, a base, o vidro aceso (luz), as quatro colunas, o telhado e a argola
    m.tubo('ferro', [Vector((0, 0, 1.91)), Vector((0, 0, 2.09))], [0.035, 0.03], lados=4)
    m.caixa('ferro', (0, 0, 2.115), (0.28, 0.28, 0.05), torto=0.003, chanfro=0)
    m.caixa('luz', (0, 0, 2.275), (0.2, 0.2, 0.27), chanfro=0)
    for sx in (-1, 1):
        for sy in (-1, 1):
            m.caixa('ferro', (sx * 0.115, sy * 0.115, 2.275), (0.035, 0.035, 0.29), chanfro=0)
    m.tubo('ferro', [Vector((0, 0, 2.41)), Vector((0, 0, 2.57))], [0.2, 0.02], lados=4, fase=PONTA)
    argola = m.arco(7, 0, 2.62, 0.04, 0.04, 0, math.tau)
    m.tubo('ferro', [Vector((x, 0, z)) for x, z in argola], [0.012] * len(argola), lados=3, tampa=False)
    return m


def grade():
    """Um metro de cerca (repetido em volta do cemitério: poucos triângulos): a mureta, as lanças, as travessas e os arcos."""
    m = Modelo('grade', semente=45)
    # 13/dez: 450 -> 220 triângulos (são 190 cópias): sem o corte da grade do mundo e sem as faces escondidas (as pontas
    # que entram nos pilares, o pé no chão, as juntas da lança com a mureta e com a ponta); depois -> 188: os arcos em dois
    # trechos (eram três; com 2,4 cm de grossura, de longe não se vê a diferença) e o musgo sem a face de baixo.
    # 14/dez (o celular; são 228): 188 -> 130. A lança e a ponta num tubo só de 3 lados (a cabeça abre e fecha: o
    # contorno da lança fica); saíram os arcos entre as lanças (finos demais para pintar e quase invisíveis de longe) e a
    # placa de musgo da mureta
    m.cortar = False
    m.tirar(m.caixa('blocos', (0, 0, 0.1), (1.0, 0.22, 0.2), torto=0.004, chanfro=0), (1, 0, 0), (-1, 0, 0), (0, 0, -1))
    for z in (0.33, 1.1):
        m.tirar(m.caixa('ferro', (0, 0, z), (1.0, 0.04, 0.045), chanfro=0), (1, 0, 0), (-1, 0, 0))
    for i in range(6):
        x = -0.415 + i * 0.166
        dx = math.sin(math.radians(4)) * 0.54 if i == 4 else 0  # uma lança torta
        m.tubo('ferro', [Vector((x - dx, 0, 0.2)), Vector((x + dx * 0.98, 0, 1.25)), Vector((x + dx * 1.04, 0, 1.29)),
                         Vector((x + dx * 1.2, 0, 1.39))], [0.022, 0.022, 0.05, 0.003], lados=3, fase=math.pi / 2, tampa=False)
    return m


def portao():
    """O portão de duas folhas, fechado (2,56 m; o jogo estica na largura entre os pilares).
    13/dez: sem os arabescos embaixo e sem a cruz celta no alto (detalhe fino que de longe não aparece);
    sem a grade do mundo (o ferro é liso), o arco em menos trechos e as pontas sem a tampa escondida: 1240 -> uns 500."""
    m = Modelo('portao', semente=47)
    m.cortar = False
    for s in (-1, 1):
        alto = lambda x: 1.5 + 0.3 * math.sin((1.25 - abs(x)) / 1.2 * math.pi / 2)  # o arco sobe para o meio
        m.caixa('ferro', (s * 1.25, 0, 0.9), (0.06, 0.06, 1.8), chanfro=0)  # o lado
        m.caixa('ferro', (s * 0.05, 0, 0.92), (0.06, 0.06, 1.84), chanfro=0)  # o meio
        for z in (0.1, 0.56):
            m.caixa('ferro', (s * 0.65, 0, z), (1.2, 0.05, 0.06), chanfro=0)
        arco = [s * (1.25 - 1.2 * i / 4) for i in range(5)]
        m.tubo('ferro', [Vector((x, 0, alto(x))) for x in arco], [0.03] * 5, lados=4, tampa=False)
        for i in range(6):  # as barras com as lanças acima do arco
            x = s * (0.21 + 0.17 * i)
            topo = alto(x) + 0.1
            m.caixa('ferro', (x, 0, (0.1 + topo) / 2), (0.03, 0.03, topo - 0.1), chanfro=0)
            m.tubo('ferro', [Vector((x, 0, topo)), Vector((x, 0, topo + 0.12))], [0.04, 0.004], lados=4, fase=PONTA, tampa=False)
        argola = m.arco(7, s * 0.14, 0.92, 0.06, 0.06, 0, math.tau)  # a argola
        m.tubo('ferro', [Vector((x, -0.05, z)) for x, z in argola], [0.012] * len(argola), lados=3, tampa=False)
    return m


# ---- os mausoléus, o anjo e a capela (as referências: os blocos de pedra, o telhado de ardósia, os arcos góticos, as
# portas de ferro, as velas; a capela em ruína com a rosácea acesa e meio telhado caído; o anjo que chora)
def _ogiva(cx, z0, meia, alto, ponta, n=4):
    """Os pontos de um arco ogival (x z), de baixo à esquerda até baixo à direita: a porta, a janela gótica."""
    esq = [(cx - meia + meia * (1 - math.cos(a)), alto + (ponta - alto) * math.sin(a))
           for a in (i / n * math.pi / 2 for i in range(n + 1))]
    dir_ = [(2 * cx - x, z) for x, z in reversed(esq[:-1])]
    return [(cx - meia, z0)] + esq + dir_ + [(cx + meia, z0)]


def _moldura(m, fam, pts, y, r):
    m.tubo(fam, [Vector((x, y, z)) for x, z in pts], [r] * len(pts), lados=4, tampa=False)


def _telhado(m, meia, alto, cume, y0, y1, fam='telhas', so=None):
    """O telhado de duas águas (a cumeeira ao longo de y): as duas placas inclinadas; so = -1 ou 1 faz só um lado."""
    ang = math.degrees(math.atan2(cume - alto, meia))
    comp = math.hypot(meia, cume - alto) + 0.3
    for s in (-1, 1):
        if so is not None and s != so[0]:
            continue
        a, b = (so[1], so[2]) if so is not None else (y0, y1)
        c = math.cos(math.radians(ang))
        m.caixa(fam, (s * (comp / 2 - 0.05) * c, (a + b) / 2, cume - (comp / 2 - 0.05) * math.sin(math.radians(ang)) + 0.06),
                (comp, b - a, 0.12), giro=(0, s * ang, 0), chanfro=0, torto=0.01)


def _velas(m, cx, cy, z, n, sorte_alt):
    """Um bloco de pedra com velas de cera escorrida; a chama é "luz". 14/dez: o bloco reto e sem o fundo, as velas de
    4 lados (176 -> uns 90 triângulos)."""
    m.tirar(m.caixa('pedra', (cx, cy, z / 2), (0.55, 0.5, z), chanfro=0, torto=0.01), (0, 0, -1))
    for i in range(n):
        x, y = cx + (i - (n - 1) / 2) * 0.15, cy + (0.06 if i % 2 else -0.06)
        _vela(m, x, y, z, sorte_alt[i % len(sorte_alt)])


def _vela(m, x, y, z, h):
    """A vela (14/dez, a pedido: em planos): dois planos cruzados de cera, finos (o desenho dos dois lados), e dois da
    chama, que o jogo anima. A estampa conta do alto da vela: o escorrido fica em cima em qualquer altura."""
    alto, salto = Vector((x, y, z + h)), m.sorte.randint(0, 3)  # o tempo da chama: as velas vizinhas não piscam juntas
    for a in (0.4, 0.4 + math.pi / 2):
        e, n = (math.cos(a), math.sin(a), 0), (-math.sin(a), math.cos(a), 0)
        v = m.caixa('cera', (x, y, z + h / 2), (0.09, 0.006, h), giro=(0, 0, math.degrees(a)), chanfro=0)
        m.tirar(v, (0, 0, 1), (0, 0, -1))
        m.estampar(v, 'vela', e, n, (-n[0], -n[1], 0), centro=alto)
        _cartao(m, 'chama', alto, e[:2], 0.07, -0.01, 0.13, fam='luz', local=True, salto=salto)


def _folha(m, hx, sinal, giro):
    """Uma folha da porta de ferro, aberta para dentro: a moldura, as barras, os arabescos embaixo e a argola. hx é a
    dobradiça (x), sinal = 1 se a folha fecha para +x; giro (graus) é o quanto ela abriu."""
    a = math.radians(giro)
    dx, dy = math.cos(a) * sinal, math.sin(a)  # para onde a folha vai, saindo da dobradiça

    def em(u, z, f=0.0):  # u: m da dobradiça ao longo da folha; f: para fora do plano dela
        return Vector((hx + dx * u - dy * f * sinal, -1.72 + dy * u + dx * f * sinal * 0, z))

    g = giro * sinal
    for u, larg in ((0.02, 0.05), (0.66, 0.05)):  # os montantes
        c = em(u, 1.25)
        m.caixa('ferro', (c.x, c.y, 1.25), (larg, 0.05, 1.9), giro=(0, 0, g), chanfro=0)
    for z in (0.33, 1.0, 2.15):  # as travessas
        c = em(0.34, z)
        m.caixa('ferro', (c.x, c.y, z), (0.68, 0.045, 0.06), giro=(0, 0, g), chanfro=0)
    for u in (0.18, 0.34, 0.5):  # as barras
        c = em(u, 1.58)
        m.caixa('ferro', (c.x, c.y, 1.58), (0.03, 0.03, 1.14), giro=(0, 0, g), chanfro=0)
    for cu in (0.2, 0.48):  # os arabescos embaixo, entre as travessas
        pts = [(cu + math.cos(t) * r, 0.66 + math.sin(t) * r) for t, r in ((k * 0.8, 0.14 - k * 0.012) for k in range(10))]
        m.tubo('ferro', [em(u, z) for u, z in pts], [0.012] * len(pts), lados=3, tampa=False)
    argola = [(0.58 + math.cos(t) * 0.06, 1.2 + math.sin(t) * 0.06) for t in (k / 6 * math.tau for k in range(7))]
    m.tubo('ferro', [em(u, z) - Vector((0, 0.04, 0)) for u, z in argola], [0.013] * 7, lados=3, tampa=False)


def mausoleu():
    """O mausoléu grande (12/dez, refeito pelas referências e no meio da praça): oco, com a porta de ferro aberta para
    entrar. Os blocos, os pilares de canto com o escudo e os pináculos, as pilastras e o arco duplo da porta, o corvo de
    asas abertas no frontão, o telhado de ardósia, as janelas góticas dos lados, os degraus com os blocos das velas; por
    dentro, o piso de pedra, o forro e o sarcófago com uma vela acesa. A frente é -y (no jogo, +z)."""
    m = Modelo('mausoleu', semente=51)
    m.repete = True  # 14/dez: a textura repete no jogo (estilo.py, repete): sem o corte de 1 m
    m.caixa('blocos', (0, 0.4, 0.15), (5.0, 5.4, 0.3), chanfro=0, torto=0.008)  # a base (o piso de dentro em cima)
    m.caixa('pedra', (0, 0.4, 0.31), (3.7, 4.1, 0.02), chanfro=0)  # o piso de pedra de dentro
    for i, (y, larg) in enumerate(((-3.0, 1.4), (-2.775, 0.95), (-2.55, 0.5))):  # os degraus
        m.caixa('pedra', (0, y, 0.05 + i * 0.1), (3.0 - i * 0.1, larg, 0.1), torto=0.004, chanfro=0)
    for s in (-1, 1):  # os blocos dos lados dos degraus, com as velas
        m.caixa('blocos', (s * 1.85, -3.0, 0.225), (0.6, 1.4, 0.45), facetas=1, torto=0.008)
        m.caixa('pedra-musgo', (s * 1.85, -3.0, 0.46), (0.64, 1.44, 0.03), chanfro=0, torto=0.006)
        for j, (dx, dy, h) in enumerate(((-0.12, -0.25, 0.32), (0.1, -0.15, 0.22), (-0.05, 0.05, 0.15), (0.12, 0.2, 0.26))):
            _vela(m, s * 1.85 + dx * s, -3.0 + dy, 0.475, h)
    # as paredes (ocas): o fundo, os lados e a frente com o vão da porta ogival
    m.caixa('blocos', (0, 2.625, 1.8), (4.4, 0.35, 3.0), chanfro=0)
    for s in (-1, 1):
        m.caixa('blocos', (s * 2.025, 0.4, 1.8), (0.35, 4.8, 3.0), chanfro=0)
        m.caixa('blocos', (s * 1.45, -1.825, 1.8), (1.5, 0.35, 3.0), chanfro=0)
    m.caixa('blocos', (0, -1.825, 3.05), (1.4, 0.35, 0.5), chanfro=0)
    porta = _ogiva(0, 0.3, 0.7, 2.2, 2.8)
    meia = [(x, z) for x, z in porta[1:-1] if x < -0.001]
    m.perfil('blocos', [(-0.7, 2.8)] + meia, -2.0, -1.65)  # os cantos entre o arco e a verga
    m.perfil('blocos', [(0.7, 2.8)] + [(-x, z) for x, z in reversed(meia)], -2.0, -1.65)
    _moldura(m, 'pedra', porta, -2.04, 0.1)  # o arco duplo
    _moldura(m, 'pedra', _ogiva(0, 0.3, 0.88, 2.25, 3.05), -2.06, 0.08)
    for s in (-1, 1):  # as pilastras da porta: a base, o fuste, o capitel
        m.caixa('pedra', (s * 1.1, -2.1, 0.45), (0.5, 0.32, 0.3), chanfro=0, torto=0.005)
        m.caixa('pedra', (s * 1.1, -2.08, 1.75), (0.38, 0.26, 2.4), facetas=1, torto=0.004)
        m.caixa('pedra', (s * 1.1, -2.1, 3.0), (0.52, 0.34, 0.16), chanfro=0, torto=0.004)
    # o tímpano de grade em cima das folhas (no arco) e as folhas abertas para dentro
    m.caixa('ferro', (0, -1.75, 2.2), (1.4, 0.04, 0.05), chanfro=0)
    for k in range(5):
        a = math.radians(20 + k * 35)
        m.caixa('ferro', (math.cos(a) * 0.3, -1.75, 2.2 + math.sin(a) * 0.3), (0.025, 0.025, 0.6),
                giro=(0, 90 - math.degrees(a), 0), chanfro=0)
    _folha(m, -0.68, 1, 72)
    _folha(m, 0.68, -1, 78)
    # os pilares de canto: a base, o fuste de blocos, a faixa, o escudo, o capitel e o pináculo
    for s in (-1, 1):
        for y, frente in ((-2.15, True), (2.95, False)):
            m.caixa('pedra-musgo', (s * 2.35, y, 0.5), (0.86, 0.86, 0.4), facetas=1, torto=0.01)
            m.caixa('blocos', (s * 2.35, y, 2.25), (0.66, 0.66, 3.1), facetas=1, torto=0.006)
            m.caixa('pedra', (s * 2.35, y, 3.05), (0.76, 0.76, 0.12), chanfro=0, torto=0.004)
            m.caixa('pedra', (s * 2.35, y, 3.87), (0.8, 0.8, 0.16), facetas=1, torto=0.005)
            m.tubo('pedra', [Vector((s * 2.35, y, 3.95)), Vector((s * 2.35, y, 4.75))], [0.26, 0.01], lados=4, fase=PONTA, torto=0.004)
            if frente:
                escudo = [(-0.16, 0.18), (0.16, 0.18), (0.16, -0.02), (0.08, -0.16), (0, -0.2), (-0.08, -0.16), (-0.16, -0.02)]
                m.perfil('pedra', [(s * 2.35 + x, 3.45 + z) for x, z in escudo], y - 0.36, y - 0.32, torto=0.003)
    # a cornija, o frontão com a moldura, o corvo de asas abertas; o fundo da empena; o forro de dentro
    m.caixa('pedra', (0, 0.4, 3.38), (4.9, 5.5, 0.16), facetas=1, torto=0.005)
    m.perfil('blocos', [(-2.1, 3.46), (2.1, 3.46), (0, 4.36)], -2.2, -2.0)
    m.perfil('blocos', [(-2.1, 3.46), (2.1, 3.46), (0, 4.36)], 2.8, 3.0)
    _moldura(m, 'pedra', [(-2.25, 3.44), (0, 4.44), (2.25, 3.44)], -2.24, 0.08)
    m.caixa('blocos', (0, 0.4, 3.25), (3.7, 4.45, 0.1), chanfro=0)
    m.tubo('pedra', [Vector((0, -2.22, 4.42)), Vector((0, -2.22, 4.8))], [0.09, 0.005], lados=4, fase=PONTA)
    m.tubo('pedra', [Vector((0, -2.32, 3.66)), Vector((0, -2.34, 3.82)), Vector((0, -2.37, 3.94))], [0.1, 0.11, 0.07], lados=6, torto=0.006)
    m.esfera('pedra', (0.03, -2.4, 4.0), 0.07, torto=0.005)
    m.tubo('pedra', [Vector((0.06, -2.44, 3.99)), Vector((0.13, -2.47, 3.96))], [0.025, 0.003], lados=4)  # o bico
    asa = [(0.07, 3.82), (0.22, 3.96), (0.42, 4.07), (0.62, 4.1), (0.78, 4.02), (0.66, 3.97), (0.74, 3.9), (0.58, 3.88),
           (0.64, 3.8), (0.46, 3.8), (0.48, 3.73), (0.28, 3.74), (0.1, 3.7)]
    for s in (-1, 1):
        pts = asa if s > 0 else [(-x, z) for x, z in reversed(asa)]
        m.perfil('pedra', pts, -2.31, -2.26, torto=0.004)
    m.perfil('pedra', [(-0.1, 3.62), (0.1, 3.62), (0.06, 3.52), (-0.06, 3.52)], -2.3, -2.26)  # a cauda
    _telhado(m, 2.35, 3.46, 4.38, -2.35, 3.15)
    m.caixa('pedra', (0, 0.4, 4.4), (0.16, 5.5, 0.1), chanfro=0)
    # as janelas góticas dos lados: o fundo escuro, a moldura e o peitoril; os mainéis
    for s in (-1, 1):
        for y in (-0.3, 1.3):
            jan = _ogiva(y, 1.1, 0.32, 2.2, 2.7)
            m.perfil('ferro', jan, -0.01, 0.01, centro=(s * 2.21, 0, 0), giro=(0, 0, 90))
            m.tubo('pedra', [Vector((s * 2.23, x, z)) for x, z in jan], [0.07] * len(jan), lados=4, tampa=False)
            m.caixa('pedra', (s * 2.25, y, 1.05), (0.14, 0.86, 0.1), chanfro=0)
            m.caixa('pedra', (s * 2.23, y, 1.85), (0.05, 0.05, 1.5), chanfro=0)
    # dentro: o sarcófago com a tampa e a cruz, uma vela acesa em cima; o banco de pedra do fundo com mais velas
    m.caixa('pedra', (0, 1.4, 0.62), (0.95, 2.0, 0.6), facetas=1, torto=0.006)
    m.caixa('pedra', (0, 1.4, 0.98), (1.08, 2.14, 0.12), facetas=1, torto=0.005)
    m.caixa('pedra', (0, 1.0, 1.05), (0.06, 0.9, 0.03), chanfro=0)
    m.caixa('pedra', (0, 0.8, 1.05), (0.4, 0.06, 0.03), chanfro=0)
    _vela(m, 0.35, 0.55, 1.04, 0.22)
    m.caixa('pedra', (0, 2.3, 0.6), (2.6, 0.3, 0.6), chanfro=0, torto=0.005)
    for x, h in ((-1.0, 0.3), (-0.85, 0.18), (0.9, 0.25), (1.05, 0.14)):
        _vela(m, x, 2.3, 0.9, h)
    return m


def mausoleu_pequeno():
    """O mausoléu pequeno (2,6 x 2,8 m): os blocos, as pilastras, a porta de grade, o frontão com a cruz e o telhado."""
    m = Modelo('mausoleu-pequeno', semente=53)
    m.repete = True  # 14/dez: a textura repete no jogo (estilo.py, repete): sem o corte de 1 m
    m.caixa('blocos', (0, 0, 0.1), (2.6, 2.76, 0.2), facetas=1, torto=0.01)
    m.caixa('pedra-musgo', (0, -1.5, 0.04), (1.4, 0.3, 0.08), torto=0.006, chanfro=0)  # a soleira
    m.caixa('blocos', (0, 0.05, 1.1), (2.3, 2.4, 1.8), chanfro=0)
    for sx in (-1, 1):
        m.caixa('pedra', (sx * 1.06, -1.2, 1.1), (0.3, 0.2, 1.8), facetas=1, torto=0.005)
    m.caixa('pedra', (0, 0.05, 2.06), (2.62, 2.74, 0.12), facetas=1, torto=0.005)
    m.perfil('blocos', [(-1.2, 2.12), (1.2, 2.12), (0, 2.72)], -1.22, -1.1)
    _moldura(m, 'pedra', [(-1.3, 2.12), (0, 2.78), (1.3, 2.12)], -1.25, 0.05)
    _telhado(m, 1.3, 2.12, 2.76, -1.3, 1.4)
    m.tubo('pedra', [Vector((0, -1.25, 2.76)), Vector((0, -1.25, 2.88))], [0.07, 0.005], lados=4, fase=PONTA)
    m.caixa('pedra', (0, -1.24, 2.38), (0.05, 0.04, 0.24), chanfro=0)  # a cruz em relevo
    m.caixa('pedra', (0, -1.24, 2.42), (0.16, 0.04, 0.05), chanfro=0)
    # a porta de grade: o fundo escuro, as barras, as travessas, a argola
    m.caixa('ferro', (0, -1.16, 0.95), (1.1, 0.02, 1.5), chanfro=0)
    m.caixa('pedra', (0, -1.2, 1.74), (1.3, 0.12, 0.1), chanfro=0)
    for i in range(6):
        m.caixa('ferro', (-0.45 + i * 0.18, -1.21, 0.95), (0.035, 0.035, 1.5), chanfro=0)
    for z in (0.35, 1.55):
        m.caixa('ferro', (0, -1.22, z), (1.1, 0.03, 0.05), chanfro=0)
    argola = m.arco(7, 0.3, 0.95, 0.06, 0.06, 0, math.tau)
    m.tubo('ferro', [Vector((x, -1.25, z)) for x, z in argola], [0.012] * len(argola), lados=3, tampa=False)
    return m


# ---- as estátuas (14/dez, a pedido: estavam estranhas): a figura na pedra dos tijolos ('estatua': a face de um bloco, sem o rejunte; era a pedra
# manchada, um vulto marrom), em peças retas de poucos lados, como as lápides; a cabeça é um bloco (a bola
# facetada parecia uma pedra preciosa); as penas das asas e o quadrifólio do pedestal pintados.
ASA = [(0.12, 2.75), (0.3, 3.3), (0.5, 3.82), (0.64, 3.45), (0.67, 2.9), (0.6, 2.2), (0.5, 1.7), (0.4, 1.86), (0.3, 1.78),
       (0.18, 2.3)]  # o contorno da asa direita (x z): o ombro, a ponta no alto, as penas compridas embaixo


def _pinta_asa():
    """As penas da asa na pedra da estátua, de leve (14/dez, a pedido: limpo, sem contorno forte): duas fileiras de
    escamas em cima e os sulcos das penas compridas embaixo, só um tom mais escuros que a pedra e sem a beirada clara."""
    img = texturas.estatua(random.Random(197)) + texturas.estatua(random.Random(199))
    T = texturas._tons((0.35, 0.33, 0.40), 5)
    T = [T[1], T[1], T[2], T[2], T[2], T[2]]  # o sulco T[1]; embaixo dele, o tom do meio (nada de brilho)
    linhas = []
    for k, z in enumerate((3.35, 2.95)):  # as fileiras de escamas, desencontradas
        x, fila = 0.1 + (k % 2) * 0.07, []
        while x < 0.72:
            fila += [(x, z), (x + 0.07, z - 0.08)]
            x += 0.14
        linhas.append(fila)
    for x in (0.24, 0.36, 0.48, 0.6):  # as penas compridas, do meio até a ponta de baixo
        linhas.append([(x, 2.5), (x - 0.02, 1.75)])
    _entalhe(img, 'anjo-asa', linhas, T)
    return img


estampa('anjo-asa', cel=(5, 3), tam=(1, 2), u=(0.1, 0.7), v=(1.66, 3.86), pintar=_pinta_asa)


def anjo():
    """O anjo que chora (3,8 m): o pedestal, a túnica, as mãos no rosto, a cabeça baixa e as asas de penas.
    14/dez: 640 -> uns 250 triângulos."""
    m = Modelo('anjo', semente=55)
    m.cortar = False
    _pedra(m, 'pedra-musgo', (0, 0, 0.12), (1.3, 1.3, 0.24), torto=0.01)  # o pedestal
    _pedra(m, 'blocos', (0, 0, 0.6), (1.0, 1.0, 0.72), torto=0.006)
    _pedra(m, 'pedra', (0, 0, 1.02), (1.14, 1.14, 0.12), torto=0.005, chao=False)
    # a túnica: uma peça de torno de 6 lados que estreita até a cintura e fecha nos ombros
    m.torno('estatua', [(0.36, 1.08), (0.27, 1.9), (0.2, 2.45), (0.23, 2.88), (0.1, 3.0), (0, 3.04)], lados=6, fase=math.pi / 6, torto=0.02)
    m.caixa('estatua', (0, -0.07, 3.17), (0.2, 0.22, 0.25), giro=(-25, 0, 0), chanfro=0, torto=0.01)  # a cabeça, baixa
    m.caixa('estatua', (0, -0.21, 3.15), (0.22, 0.07, 0.16), giro=(-20, 0, 0), chanfro=0, torto=0.008)  # as mãos no rosto
    for s in (-1, 1):
        # o braço: o ombro, o cotovelo para a frente, a mão no rosto
        m.tubo('estatua', [Vector((s * 0.21, 0, 2.86)), Vector((s * 0.2, -0.2, 2.62)), Vector((s * 0.07, -0.2, 3.1))],
               [0.07, 0.06, 0.05], lados=4, fase=PONTA, tampa=False)
        # a asa: o perfil atrás (+y), aberto para trás; as penas na estampa
        pts = ASA if s > 0 else [(-x, z) for x, z in reversed(ASA)]
        asa = m.perfil('estatua', pts, 0.12, 0.18, giro=(0, 0, -s * 18), torto=0.006)
        m.estampar(asa, 'anjo-asa', (s, 0, 0), (0, 1, 0), (0, -1, 0))
    return m


def capela():
    """A capela em ruína (9,4 x 14,7 m): as paredes de blocos, a fachada com a porta ogival e a rosácea acesa, as torres
    com as agulhas, os vitrais acesos dos lados, o telhado com um lado caído (as vigas à mostra), o entulho e as velas."""
    m = Modelo('capela', semente=57)
    m.repete = True  # 14/dez: a textura repete no jogo (estilo.py, repete): sem o corte de 1 m
    m.caixa('blocos', (0, -0.05, 0.15), (9.0, 13.5, 0.3), chanfro=0, torto=0.01)
    m.caixa('pedra', (0, -7.3, 0.075), (3.4, 1.4, 0.15), torto=0.006, chanfro=0)  # os degraus
    m.caixa('pedra', (0, -7.0, 0.225), (3.0, 0.8, 0.15), torto=0.006, chanfro=0)
    for sx in (-1, 1):
        m.caixa('blocos', (sx * 4.1, 0, 2.9), (0.6, 12.4, 5.2), chanfro=0)  # as paredes dos lados
        m.caixa('pedra', (sx * 4.15, 0, 5.55), (0.8, 12.6, 0.2), facetas=1, torto=0.01)
        m.caixa('blocos', (sx * 2.75, -6.15, 2.9), (3.3, 0.7, 5.2), chanfro=0)  # a fachada, dos lados da porta
        for y in (-3.7, 0.2, 3.9):  # os vitrais acesos (atravessam a parede) e a moldura de fora
            jan = _ogiva(y, 1.95, 0.56, 4.0, 4.56)
            m.perfil('luz', jan, -sx * 3.78, -sx * 4.44, giro=(0, 0, 90))
            m.tubo('pedra', [Vector((sx * 4.44, x, z)) for x, z in jan], [0.09] * len(jan), lados=4, tampa=False)
            m.caixa('pedra', (sx * 4.45, y, 1.88), (0.2, 1.3, 0.14), chanfro=0)
        # as torres da frente com as agulhas; os pináculos do fundo
        m.caixa('blocos', (sx * 4.3, -6.2, 3.75), (1.2, 1.2, 7.5), facetas=1, torto=0.008)
        m.caixa('pedra', (sx * 4.3, -6.2, 7.6), (1.4, 1.4, 0.25), facetas=1, torto=0.006)
        m.tubo('pedra', [Vector((sx * 4.3, -6.2, 7.72)), Vector((sx * 4.3, -6.2, 11.2))], [0.68, 0.02], lados=4, fase=PONTA, torto=0.01)
        m.caixa('blocos', (sx * 4.3, 6.3, 3.1), (0.9, 0.9, 6.2), facetas=1, torto=0.008)
        m.tubo('pedra', [Vector((sx * 4.3, 6.3, 6.2)), Vector((sx * 4.3, 6.3, 7.9))], [0.48, 0.02], lados=4, fase=PONTA)
        # o vão em cima da porta (os cantos entre o arco e o retângulo)
        meia = [(x, z) for x, z in _ogiva(0, 3.0, 1.1, 3.0, 4.2)[1:-1] if s_ok(x, sx)]
        m.perfil('blocos', [(sx * 1.1, 4.3)] + (meia if sx < 0 else list(reversed(meia))), -6.5, -5.8)
        _velas(m, sx * 2.1, -7.35, 0.35, 3, (0.3, 0.2, 0.14))
    m.caixa('blocos', (0, 6.2, 2.9), (7.6, 0.6, 5.2), chanfro=0)  # o fundo
    m.caixa('blocos', (0, -6.15, 4.9), (2.2, 0.7, 1.2), chanfro=0)  # em cima da porta
    porta = _ogiva(0, 0.3, 1.1, 3.0, 4.2)
    _moldura(m, 'pedra', porta, -6.55, 0.13)
    # o frontão com a rosácea acesa, a moldura e as divisões; a cruz no alto
    m.perfil('blocos', [(-4.0, 5.5), (4.0, 5.5), (0, 8.9)], -6.5, -5.85)
    m.perfil('blocos', [(-4.0, 5.5), (4.0, 5.5), (0, 8.9)], 5.9, 6.5)  # a empena do fundo
    _moldura(m, 'pedra', [(-4.1, 5.5), (0, 9.0), (4.1, 5.5)], -6.52, 0.12)
    roda = m.arco(13, 0, 7.0, 0.85, 0.85, 0, math.tau)[:-1]
    m.perfil('luz', roda, -6.53, -6.5)  # na frente do frontão
    m.tubo('pedra', [Vector((x, -6.58, z)) for x, z in roda + roda[:1]], [0.11] * 13, lados=4, tampa=False)
    for a in range(4):
        m.caixa('pedra', (0, -6.56, 7.0), (1.7, 0.06, 0.07), giro=(0, a * 45, 0), chanfro=0)
    m.caixa('pedra', (0, -6.2, 9.6), (0.2, 0.2, 1.4), chanfro=0)
    m.caixa('pedra', (0, -6.2, 9.9), (0.8, 0.2, 0.2), chanfro=0)
    # o telhado: o lado direito inteiro; o esquerdo só no fundo, e as vigas de madeira à mostra no buraco
    _telhado(m, 4.4, 5.5, 8.9, -6.0, 6.4, so=(1, -6.0, 6.4))
    _telhado(m, 4.4, 5.5, 8.9, -6.0, 6.4, so=(-1, 1.6, 6.4))
    m.caixa('madeira', (0, 0.2, 8.85), (0.22, 12.4, 0.22), chanfro=0)  # a cumeeira
    for y in (-4.5, -2.4, -0.3):
        m.tubo('madeira', [Vector((-4.0, y, 5.6)), Vector((-1.9, y + 0.2, 7.3)), Vector((0, y, 8.8))], [0.1, 0.1, 0.1], lados=4, torto=0.02)
    m.tubo('madeira', [Vector((-3.6, -1.4, 0.35)), Vector((-2.4, -1.1, 2.6))], [0.1, 0.1], lados=4)  # uma viga caída
    for i, (x, y) in enumerate(((-3.0, -2.2), (-2.4, -1.4), (-3.2, -0.6), (2.6, 5.2), (-1.4, -7.8))):  # o entulho
        m.caixa('pedra', (x, y, 0.42), (0.5 - i * 0.04, 0.4, 0.25), giro=(4, -6, 25 * i), facetas=1, torto=0.04)
    return m


# ---- a igreja do meio do cemitério (12/dez, as referências da igreja): o túmulo do Mestre. A nave oca de 9 x 18,8 m, a
# torre do sino saindo da fachada, os contrafortes com os pináculos, as janelas abertas na parede (os vitrais são modelos
# à parte, para quebrar na cena dos corvos: vitral e vitral-quebrado), as colunas e os arcos de dentro, o altar em
# degraus no fundo. A frente é -y (no jogo, +z).

# as janelas dos lados: o meio (y), a meia largura, o peitoril, onde o arco começa e a ponta (z, em m)
JANELA = (0.65, 1.8, 5.4, 6.3)
JANELAS_LADO = (-5.8, -1.25, 3.25, 7.8)
CONTRAFORTES = (-3.5, 1.0, 5.5)
# as do fundo (x): a do meio, alta, e as duas menores
JANELAS_FUNDO = ((0.0, 0.6, 2.0, 5.6, 6.4), (-1.6, 0.45, 2.2, 4.8, 5.5), (1.6, 0.45, 2.2, 4.8, 5.5))


def _lanceta(cx, z0, meia, alto, ponta, n=3):
    """O arco gótico de verdade (os pontos x z, como _ogiva): dois arcos de círculo, cada um com o centro do lado de lá,
    que se encontram em ponta no alto. A ponta precisa subir pelo menos a meia largura acima de onde o arco começa.
    14/dez: 3 trechos de cada lado (eram 5): o arco das janelas, do vidro e das molduras fica facetado, como o resto."""
    h = ponta - alto
    R = max((meia * meia + h * h) / (2 * meia), meia)
    c = cx - meia + R
    fim = math.acos(max(-1.0, min(1.0, (cx - c) / R)))
    esq = [(c + R * math.cos(t), alto + R * math.sin(t)) for t in (math.pi + (fim - math.pi) * i / n for i in range(n + 1))]
    esq[-1] = (cx, ponta)
    dir_ = [(2 * cx - x, z) for x, z in reversed(esq[:-1])]
    return [(cx - meia, z0)] + esq + dir_ + [(cx + meia, z0)]


def _parede(m, ao_longo_y, f0, f1, u0, u1, z0, z1, vaos, fam='blocos', fora=None):
    """Uma parede reta com vãos de arco ogival (as janelas, as arcadas): os pedaços de caixa entre eles, embaixo e em
    cima, e os cantos do arco. u corre ao longo da parede, f0..f1 é a espessura; vaos = (meio, meia, peitoril, alto,
    ponta). fora = a coordenada da face de fora: a moldura de pedra em volta de cada vão e o peitoril."""
    def bloco(ua, ub, za, zb):
        if ub - ua < 1e-3 or zb - za < 1e-3:
            return
        c, t = ((ua + ub) / 2, (za + zb) / 2), (ub - ua, zb - za)
        if ao_longo_y:
            m.caixa(fam, ((f0 + f1) / 2, c[0], c[1]), (abs(f1 - f0), t[0], t[1]), chanfro=0)
        else:
            m.caixa(fam, (c[0], (f0 + f1) / 2, c[1]), (t[0], abs(f1 - f0), t[1]), chanfro=0)

    def em(u, z, f):
        return Vector((f, u, z)) if ao_longo_y else Vector((u, f, z))

    u = u0
    for cu, meia, pe, alto, ponta in sorted(vaos):
        bloco(u, cu - meia, z0, z1)
        bloco(cu - meia, cu + meia, z0, pe)
        bloco(cu - meia, cu + meia, ponta, z1)
        arco = _lanceta(cu, pe, meia, alto, ponta)[1:-1]
        esq = [(cu - meia, ponta)] + [(x, z) for x, z in arco if x <= cu + 1e-4]
        dir_ = [(cu + meia, ponta)] + list(reversed([(x, z) for x, z in arco if x >= cu - 1e-4]))
        for pts in (esq, dir_):
            if ao_longo_y:
                m.perfil(fam, pts, -f0, -f1, giro=(0, 0, 90))
            else:
                m.perfil(fam, pts, f0, f1)
        if fora is not None:
            # a moldura (14/dez: era um tubo de 4 lados, 64 triângulos por janela): uma faixa chapada de 15 cm em volta
            # do vão, saindo 6 cm da parede; só a frente e a beirada de fora (a de dentro emenda com o vão)
            sai = math.copysign(1.0, fora - (f0 + f1) / 2)
            frente, fundo = fora + sai * 0.03, fora - sai * 0.03
            dentro, borda = _lanceta(cu, pe, meia, alto, ponta), _lanceta(cu, pe, meia + 0.15, alto, ponta + 0.15)
            vi = [m.bm.verts.new(em(x, z, frente)) for x, z in dentro]
            vo = [m.bm.verts.new(em(x, z, frente)) for x, z in borda]
            vf = [m.bm.verts.new(em(x, z, fundo)) for x, z in borda]
            for i in range(len(borda) - 1):
                m.bm.faces.new((vi[i], vi[i + 1], vo[i + 1], vo[i]))
                m.bm.faces.new((vo[i], vo[i + 1], vf[i + 1], vf[i]))
            m._acabar(vi + vo + vf, 'pedra', 0, 0)
            if pe > z0 + 0.01:
                if ao_longo_y:
                    m.caixa('pedra', (fora, cu, pe - 0.06), (0.24, 2 * meia + 0.3, 0.14), chanfro=0)
                else:
                    m.caixa('pedra', (cu, fora, pe - 0.06), (2 * meia + 0.3, 0.24, 0.14), chanfro=0)
        u = cu + meia
    bloco(u, u1, z0, z1)


def _flor(r, a, lobos, n):
    """Os pontos (x z) de uma flor fechada de lobos (o quadrifólio, as pétalas da rosácea), com o primeiro repetido."""
    return [((r + a * math.cos(lobos * t)) * math.cos(t), (r + a * math.cos(lobos * t)) * math.sin(t)) for t in (k / n * math.tau for k in range(n + 1))]


def _pinaculo(m, x, y, z, lado, alto):
    """O pináculo: o bloco e a agulha de 4 lados. 14/dez: o bloco reto, sem o fundo, e sem a bolinha na ponta (eram uns
    120 triângulos); a faixa de cima pintada no bloco (_pinta_pinaculo; era uma caixa): 20."""
    v = m.caixa('pedra', (x, y, z + lado * 0.5), (lado, lado, lado), chanfro=0, torto=0.004)
    m.tirar(v, (0, 0, -1))
    alto_bloco = (x, y, z + lado)
    m.estampar(v, 'pinaculo', (1, 0, 0), (0, 1, 0), (0, -1, 0), centro=alto_bloco)
    m.estampar(v, 'pinaculo', (0, 1, 0), (1, 0, 0), (-1, 0, 0), centro=alto_bloco)
    m.tubo('pedra', [Vector((x, y, z + lado)), Vector((x, y, z + lado + alto))], [lado * 0.62, 0.01], lados=4, fase=PONTA,
           torto=0.004, tampa=False)


def _gargula(m, x, y, z, s):
    """A gárgula agachada na quina, olhando para fora (s: o lado), as asas fechadas para trás. 14/dez: fica a 7 m do chão,
    só a silhueta conta: o corpo de 4 lados, a cabeça num bloco (era uma bola) e sem as patas (180 -> uns 70 triângulos)."""
    m.caixa('pedra', (x, y + 0.1, z - 0.1), (0.5, 0.7, 0.2), chanfro=0, torto=0.01)  # a mísula
    m.tubo('pedra', [Vector((x, y + 0.3, z)), Vector((x + s * 0.05, y - 0.05, z + 0.35)), Vector((x + s * 0.08, y - 0.3, z + 0.5))],
           [0.2, 0.22, 0.12], lados=4, fase=PONTA, torto=0.01, tampa=False)
    m.caixa('pedra', (x + s * 0.1, y - 0.42, z + 0.52), (0.26, 0.28, 0.24), giro=(-20, 0, s * 10), chanfro=0, torto=0.01)
    m.tubo('pedra', [Vector((x + s * 0.1, y - 0.54, z + 0.48)), Vector((x + s * 0.12, y - 0.66, z + 0.42))], [0.08, 0.03], lados=4, tampa=False)
    for k in (-1, 1):
        m.perfil('pedra', [(0, 0), (0.35, 0.45), (0.2, -0.05)], -0.03, 0.03, centro=(x + k * 0.2, y + 0.1, z + 0.25),
                 giro=(0, 0, 90 + k * 25))


ROSACEA = (0, 5.85, 1.05)  # o centro (x z) e o raio do vidro da rosácea


def _pinta_rosacea():
    """O vidro da rosácea (14/dez: os raios e o anel de pétalas eram de pedra em 3D, 600 triângulos): o vitral aceso, com
    os 8 raios, os 8 lobos entre eles, o anel do meio e o miolo pintados por cima, numa pedra cinza mais clara que o chumbo dos vidros
    (no escuro dele o desenho sumia na grade de losangos; o vidro todo brilha, a pedra pintada também, mas pouco)."""
    a = [texturas.vitral(random.Random(s)) for s in (211, 213, 217, 219)]
    img = [[(*p, VIDRO_A) for p in a[0][r] + a[1][r]] for r in range(32)] + [[(*p, VIDRO_A) for p in a[2][r] + a[3][r]] for r in range(32)]
    cx, cz, R = ROSACEA
    pedra = [(0.2, 0.19, 0.22, 1.0), (0.25, 0.24, 0.27, 1.0)]
    P = _textura('pedra-lapide')
    for r in range(64):
        for c in range(64):
            x, z = _do_pixel('rosacea', c + 0.5, r + 0.5)
            d, t = math.hypot(x - cx, z - cz), math.atan2(z - cz, x - cx)
            if d > R - 0.13:  # o anel de pedra em volta (14/dez: era um tubo de 240 triângulos), mais escuro na beirada
                img[r][c] = (*_tom(P[r % 32][c % 32], 0.7 if d < R - 0.1 else 1.0), 1.0)
                continue
            raio = d < R - 0.08 and min(abs(math.sin(t - k * math.pi / 4)) for k in range(4)) * d < 0.035
            petala = abs(d - (0.5 + 0.36 * abs(math.sin(4 * t)))) < 0.045  # os 8 lobos entre os raios
            anel = abs(d - 0.24) < 0.04
            if d < 0.08 or raio or petala or anel:
                img[r][c] = pedra[(r + c) % 7 == 0]
    return img


estampa('rosacea', cel=(2, 4), tam=(2, 2), u=(-ROSACEA[2], ROSACEA[2]), v=(ROSACEA[1] - ROSACEA[2], ROSACEA[1] + ROSACEA[2]),
        pintar=_pinta_rosacea)


# ---- os detalhes da igreja pintados (14/dez, a pedido: o que era relevo vira textura). Nas estampas do vidro, o 4º
# número é a transparência: o vidro em VIDRO_A, a pedra pintada nele opaca (o jogo: cemiterio.ts, materialVidro)
VIDRO_A = 0.55
_TEXTURAS = {}


def _textura(nome):
    """A textura de uma família pintada aqui (texturas.py), a mesma do atlas: a mesma sorte que pintar_todas usa."""
    if nome not in _TEXTURAS:
        _TEXTURAS[nome] = texturas.NOVAS[nome](random.Random(100 + list(texturas.NOVAS).index(nome)))
    return _TEXTURAS[nome]


def _tom(c, k):
    return tuple(min(1.0, x * k) for x in c[:3])


def _ate_linha(x, z, pts):
    """A distância do ponto (x z) até a linha que passa pelos pontos."""
    d = 9.0
    for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
        dx, dz = x1 - x0, z1 - z0
        t = max(0.0, min(1.0, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz or 1)))
        d = min(d, math.hypot(x - x0 - t * dx, z - z0 - t * dz))
    return d


# o vitral: os arquinhos e o quadrifólio de pedra pintados no vidro de cima (eram tubos: 192 triângulos por janela);
# embaixo, a travessa de 3D esconde a emenda com o vidro que repete. A pintura tem 32 px por metro, como o vidro de baixo:
# os losangos seguem do mesmo jeito
VIT_MEIA, VIT_ALTO, VIT_PONTA = JANELA[0], JANELA[2] - JANELA[1], JANELA[3] - JANELA[1]
VIT_Z0 = VIT_ALTO - 0.35  # onde os arquinhos começam: a travessa de cima


def _pinta_vitral_alto():
    V, P = _textura('vitral'), _textura('pedra-lapide')
    linhas = [[(x, z) for x, z in _lanceta(s * VIT_MEIA / 2, VIT_Z0, VIT_MEIA / 2 - 0.02, VIT_Z0, VIT_ALTO + 0.05)[1:-1]] for s in (-1, 1)]
    linhas.append([(x, (VIT_ALTO + VIT_PONTA) / 2 + 0.06 + z) for x, z in _flor(0.16, 0.06, 4, 48)])
    img = []
    for r in range(64):
        linha = []
        for c in range(64):
            x, z = _do_pixel('vitral-alto', c + 0.5, r + 0.5)
            d = min(_ate_linha(x, z, l) for l in linhas)
            if d < 0.045:  # a pedra: clara no meio e a beirada mais escura, para ler como relevo
                linha.append((*_tom(P[r % 32][c % 32], 0.8 if d > 0.033 else 1.25), 1.0))
            else:
                linha.append((*V[int((1 - z % 1) * 32) % 32][int(x % 1 * 32) % 32], VIDRO_A))
        img.append(linha)
    return img


def _pinta_porta():
    """A folha da porta (de frente, o pé em z = 0,4): as tábuas, as duas ferragens com os cravos e a argola."""
    M, F = _textura('madeira'), _textura('ferro')
    img = []
    for r in range(64):
        linha = []
        for c in range(32):
            x, z = _do_pixel('porta', c + 0.5, r + 0.5)
            cor = _tom(M[r % 32][c % 32], 0.8 if c % 8 == 0 else 1.0)  # as frestas entre as tábuas
            for zf in (0.9, 2.6):
                if abs(z - zf) < 0.05:
                    cor = _tom(F[r % 32][c % 32], 1.5 if z > zf + 0.02 else 1.0)
                    if c % 6 == 3:
                        cor = (0.42, 0.4, 0.38)  # o cravo
            a = math.hypot(x - 0.34, z - 1.66)
            if abs(a - 0.09) < 0.025 or (abs(x - 0.34) < 0.04 and abs(z - 1.77) < 0.04):  # a argola e a chapa dela
                cor = (0.16, 0.15, 0.15) if z < 1.66 else (0.34, 0.32, 0.3)
            linha.append(cor)
        img.append(linha)
    return img


def _pinta_timpano():
    """O tímpano em cima da porta: a pedra e o quadrifólio de ferro (era um tubo de 96 triângulos)."""
    P = _textura('pedra-lapide')
    flor = [(x, 3.72 + z) for x, z in _flor(0.22, 0.08, 4, 64)]
    img = []
    for r in range(32):
        linha = []
        for c in range(64):
            x, z = _do_pixel('timpano', c + 0.5, r + 0.5)
            d = _ate_linha(x, z, flor)
            linha.append((0.1, 0.1, 0.11) if d < 0.035 else _tom(P[r % 32][c % 32], 0.75 if d < 0.07 else 1.0))
        img.append(linha)
    return img


def _pinta_crista():
    """Uma lança da crista do telhado (num plano recortado; eram 7 lanças em 3D com as travessas, 126 triângulos)."""
    img = [[(0.1, 0.1, 0.11, 0.0)] * 32 for _ in range(32)]
    for r in range(32):
        for c in range(32):
            x, z = _do_pixel('crista', c + 0.5, r + 0.5)
            ferro = (abs(x) < 0.022 and z < 11.12) or (abs(z - 11.0) < 0.018 and abs(x) < 0.09)
            ferro |= 11.08 < z < 11.28 and abs(x) < 0.05 * (1 - abs(z - 11.15) / 0.13)  # a ponta em losango
            ferro |= math.hypot(abs(x) - 0.09, z - 11.0) < 0.025  # as bolinhas da travessa
            if ferro:
                img[r][c] = ((0.3, 0.3, 0.32) if x < -0.005 else (0.12, 0.12, 0.13)) + (1.0,)
    return img


def _pinta_pinaculo():
    """O bloco do pináculo (contado do alto dele): a pedra e a faixa clara em cima, com a sombra embaixo (era uma
    caixa a mais em cada pináculo)."""
    P = _textura('pedra-lapide')
    img = []
    for r in range(32):
        linha = []
        for c in range(32):
            _, z = _do_pixel('pinaculo', c + 0.5, r + 0.5)
            linha.append(_tom(P[r][c], 1.3 if z > -0.1 else 0.55 if z > -0.14 else 1.0))
        img.append(linha)
    return img


estampa('vitral-alto', cel=(4, 6), tam=(2, 2), u=(-1.0, 1.0), v=(VIT_Z0, VIT_Z0 + 2.0), pintar=_pinta_vitral_alto)
estampa('porta', cel=(0, 4), tam=(1, 2), u=(-0.65, 0.65), v=(0.4, 3.0), pintar=_pinta_porta)
estampa('timpano', cel=(6, 6), tam=(2, 1), u=(-1.3, 1.3), v=(3.0, 4.3), pintar=_pinta_timpano)
estampa('crista', cel=(1, 5), tam=(1, 1), u=(-0.34, 0.34), v=(10.62, 11.3), pintar=_pinta_crista)
estampa('pinaculo', cel=(7, 3), tam=(1, 1), u=(-0.6, 0.6), v=(-1.2, 0.0), pintar=_pinta_pinaculo)


def igreja():
    m = Modelo('igreja', semente=61)
    m.repete = True  # 14/dez: a textura repete no jogo (estilo.py, repete): sem o corte de 1 m
    # o embasamento e o piso de dentro (o chão de dentro fica a 0,4 m)
    m.caixa('blocos', (0, 1.0, 0.2), (10.0, 19.2, 0.4), chanfro=0, torto=0.006)
    m.caixa('pedra', (0, 1.0, 0.41), (8.4, 17.6, 0.02), chanfro=0)
    for k in range(4):  # os degraus da porta
        m.caixa('pedra', (0, -9.0 - (1.6 - 0.4 * k) / 2, 0.05 + 0.1 * k), (4.6 - 0.3 * k, 1.6 - 0.4 * k, 0.1), torto=0.004, chanfro=0)
    for s in (-1, 1):  # os blocos das velas dos lados da escada
        _velas(m, s * 2.75, -9.9, 0.5, 4, (0.32, 0.2, 0.26, 0.14))
    # as paredes dos lados, com as 4 janelas cada
    for s in (-1, 1):
        _parede(m, True, s * 4.2, s * 4.8, -8.4, 10.4, 0, 7.0,
                [(y, *JANELA) for y in JANELAS_LADO], fora=s * 4.83)
        # os contrafortes: o pé largo, o degrau inclinado, o corpo e o pináculo acima do beiral
        for y in CONTRAFORTES:
            m.caixa('pedra-musgo', (s * 5.45, y, 0.35), (1.5, 1.0, 0.7), chanfro=0, torto=0.008)
            m.caixa('blocos', (s * 5.4, y, 1.9), (1.2, 0.8, 3.0), chanfro=0)
            m.perfil('pedra', [(4.8, 3.4), (6.0, 3.4), (5.55, 3.85), (4.8, 3.85)] if s > 0 else
                     [(-4.8, 3.4), (-4.8, 3.85), (-5.55, 3.85), (-6.0, 3.4)], y - 0.42, y + 0.42, torto=0.004)
            m.caixa('blocos', (s * 5.15, y, 5.4), (0.7, 0.7, 3.2), chanfro=0)
            _pinaculo(m, s * 5.15, y, 7.0, 0.55, 1.4)
        # a cornija do beiral
        m.caixa('pedra', (s * 4.9, 1.0, 7.05), (0.5, 19.0, 0.2), chanfro=0, torto=0.005)
    # o fundo: as três janelas e a empena com a cruz
    _parede(m, False, 9.8, 10.4, -4.2, 4.2, 0, 7.0, list(JANELAS_FUNDO), fora=10.43)
    m.perfil('blocos', [(-4.8, 7.0), (4.8, 7.0), (0, 10.6)], 9.8, 10.4)
    _moldura(m, 'pedra', [(-4.95, 7.0), (0, 10.75), (4.95, 7.0)], 10.45, 0.12)
    m.caixa('pedra', (0, 10.1, 11.3), (0.22, 0.22, 1.3), chanfro=0)
    m.caixa('pedra', (0, 10.1, 11.55), (0.8, 0.22, 0.2), chanfro=0)
    for s in (-1, 1):  # as quinas do fundo
        m.caixa('pedra-musgo', (s * 4.85, 10.2, 0.4), (1.25, 1.25, 0.8), chanfro=0, torto=0.01)
        m.caixa('blocos', (s * 4.85, 10.2, 3.7), (1.0, 1.0, 7.4), chanfro=0, torto=0.006)
        _pinaculo(m, s * 4.85, 10.2, 7.4, 0.8, 1.8)
    # a fachada: o corpo do meio mais à frente (a porta funda e a rosácea), os lados recuados até a empena
    for s in (-1, 1):
        m.caixa('blocos', (s * 3.1, -8.1, 3.5), (2.4, 0.6, 7.0), chanfro=0)
        m.caixa('blocos', (s * 1.525, -8.4, 3.6), (0.75, 1.2, 7.2), chanfro=0)
    m.perfil('blocos', [(-4.8, 7.0), (4.8, 7.0), (0, 10.6)], -8.4, -7.8)
    _moldura(m, 'pedra', [(-4.95, 7.0), (0, 10.75), (4.95, 7.0)], -8.45, 0.12)
    porta = _lanceta(0, 0.4, 1.15, 3.0, 4.3)
    m.caixa('blocos', (0, -8.4, 5.75), (2.3, 1.2, 2.9), chanfro=0)  # entre a porta e o alto
    arco = porta[1:-1]
    for pts in ([(-1.15, 4.3)] + [(x, z) for x, z in arco if x <= 1e-4], [(1.15, 4.3)] + list(reversed([(x, z) for x, z in arco if x >= -1e-4]))):
        m.perfil('blocos', pts, -9.0, -7.8)
    # o portal: os arcos em degrau e as colunetas; o tímpano com o quadrifólio de ferro (14/dez: dois arcos e duas
    # colunetas de cada lado, de 4 lados; eram três de 6)
    for i, (meia, r) in enumerate(((1.22, 0.1), (1.46, 0.12))):
        _moldura(m, 'pedra', _lanceta(0, 0.4, meia, 3.0, 4.3 + 0.24 * i), -9.04 - 0.02 * i, r)
    for s in (-1, 1):
        for x in (1.3, 1.54):
            m.tubo('pedra', [Vector((s * x, -9.06, 0.4)), Vector((s * x, -9.06, 3.0))], [0.08, 0.08], lados=4, fase=PONTA, tampa=False)
            m.caixa('pedra', (s * x, -9.06, 3.05), (0.2, 0.2, 0.12), chanfro=0)
    # o tímpano, com o quadrifólio de ferro pintado na frente (_pinta_timpano)
    v = m.perfil('pedra', _lanceta(0, 3.0, 1.15, 3.0, 4.3)[1:], -8.5, -8.3)
    m.estampar(v, 'timpano', (1, 0, 0), (0, -1, 0))
    # as folhas da porta, abertas para dentro: a madeira com as ferragens e a argola pintadas (_pinta_porta)
    for s in (-1, 1):
        a = math.radians(74)
        d = Vector((-s * math.cos(a), math.sin(a), 0))
        dob = Vector((s * 1.15, -7.85, 0))
        c = dob + d * 0.56
        g = math.degrees(math.atan2(d.y, d.x))
        v = m.caixa('madeira', (c.x, c.y, 1.7), (1.12, 0.09, 2.6), giro=(0, 0, g), chanfro=0)
        m.estampar(v, 'porta', d, (-d.y, d.x, 0), (d.y, -d.x, 0), centro=(c.x, c.y, 0))
    # a rosácea (o vidro dos dois lados da parede: de fora e de dentro); os raios, o anel de pétalas e a moldura de
    # pedra em volta são pintados no vidro (_pinta_rosacea)
    roda = m.arco(16, ROSACEA[0], ROSACEA[1], ROSACEA[2], ROSACEA[2], 0, math.tau)[:-1]
    for y, sinal in ((-9.02, -1), (-7.78, 1)):
        m.estampar(m.perfil('vitral', roda, y, y + sinal * 0.02), 'rosacea', (1, 0, 0), (0, -1, 0), (0, 1, 0))
    # as torres das quinas da frente, com as agulhas e as gárgulas
    for s in (-1, 1):
        m.caixa('pedra-musgo', (s * 4.95, -8.2, 0.4), (1.6, 1.6, 0.8), chanfro=0, torto=0.01)
        m.caixa('blocos', (s * 4.95, -8.2, 4.2), (1.3, 1.3, 8.4), chanfro=0, torto=0.006)
        m.caixa('pedra', (s * 4.95, -8.2, 4.0), (1.42, 1.42, 0.18), chanfro=0, torto=0.004)
        _pinaculo(m, s * 4.95, -8.2, 8.4, 1.1, 2.6)
        _gargula(m, s * 4.95, -9.05, 7.0, s)
    # a torre do sino: o corpo em cima do portal, o campanário aberto nos 4 lados, a cornija, os pináculos e o telhado
    m.caixa('blocos', (0, -7.3, 8.9), (3.8, 3.4, 3.4), chanfro=0)
    m.caixa('pedra', (0, -7.3, 7.25), (4.0, 3.6, 0.2), chanfro=0, torto=0.004)
    for x, y in ((-1.55, -8.65), (1.55, -8.65), (-1.55, -5.95), (1.55, -5.95)):
        m.caixa('blocos', (x, y, 11.75), (0.7, 0.7, 2.3), chanfro=0)
    for y, f0, f1 in ((-8.65, -9.0, -8.3), (-5.95, -6.3, -5.6)):  # os arcos da frente e de trás
        for pts in ([(-1.2, 12.9)] + [(x, z) for x, z in _lanceta(0, 10.6, 1.2, 11.6, 12.9)[1:-1] if x <= 1e-4],
                    [(1.2, 12.9)] + list(reversed([(x, z) for x, z in _lanceta(0, 10.6, 1.2, 11.6, 12.9)[1:-1] if x >= -1e-4]))):
            m.perfil('blocos', pts, f0, f1)
    for s in (-1, 1):  # os dos lados
        for pts in ([(-6.3, 12.9)] + [(x, z) for x, z in _lanceta(-7.3, 10.6, 1.0, 11.8, 12.9)[1:-1] if x <= -7.3 + 1e-4],
                    [(-8.3, 12.9)] + list(reversed([(x, z) for x, z in _lanceta(-7.3, 10.6, 1.0, 11.8, 12.9)[1:-1] if x >= -7.3 - 1e-4]))):
            m.perfil('blocos', pts, -s * 1.55 - 0.35, -s * 1.55 + 0.35, giro=(0, 0, 90))
    m.caixa('pedra', (0, -7.3, 10.6), (4.0, 3.6, 0.16), chanfro=0)  # o parapeito do campanário
    m.caixa('blocos', (0, -7.3, 13.25), (3.8, 3.4, 0.7), chanfro=0)
    m.caixa('pedra', (0, -7.3, 13.7), (4.2, 3.8, 0.2), chanfro=0, torto=0.005)
    m.tubo('telhas', [Vector((0, -7.3, 13.8)), Vector((0, -7.3, 16.3))], [2.55, 0.05], lados=4, fase=PONTA)
    m.caixa('pedra', (0, -7.3, 16.9), (0.2, 0.2, 1.4), chanfro=0)
    m.caixa('pedra', (0, -7.3, 17.15), (0.8, 0.2, 0.2), chanfro=0)
    for x, y in ((-1.75, -8.85), (1.75, -8.85), (-1.75, -5.75), (1.75, -5.75)):
        _pinaculo(m, x, y, 13.8, 0.4, 1.1)
    # o sino de bronze na viga, com o badalo
    m.caixa('madeira', (0, -7.3, 12.75), (3.2, 0.24, 0.24), chanfro=0)
    m.tubo('bronze', [Vector((0, -7.3, z)) for z in (12.62, 12.5, 12.15, 11.75, 11.45, 11.33)],
           [0.1, 0.32, 0.38, 0.44, 0.58, 0.6], lados=8)
    m.tubo('ferro', [Vector((0, -7.3, 12.5)), Vector((0, -7.3, 11.4))], [0.03, 0.03], lados=4)
    m.esfera('ferro', (0, -7.3, 11.35), 0.08)
    # o telhado de ardósia com a crista de ferro; o forro de madeira e as vigas por dentro
    _telhado(m, 4.8, 7.0, 10.6, -8.4, 10.4)
    m.caixa('pedra', (0, 1.0, 10.62), (0.22, 18.8, 0.14), chanfro=0)
    for i in range(7):  # 14/dez: as 7 lanças em dois planos cruzados, pintadas e recortadas (_pinta_crista)
        y = -5.4 + i * 2.3
        for eixo in ((1, 0), (0, 1)):
            _cartao(m, 'crista', (0, y, 0), eixo, 0.3, 10.62, 11.3, fam='ferro', local=True, recorte=True)
    m.caixa('madeira', (0, 1.0, 7.05), (8.4, 17.6, 0.1), chanfro=0)
    for y in CONTRAFORTES + (-7.6, 9.6):
        m.caixa('madeira', (0, y, 6.82), (8.4, 0.3, 0.32), chanfro=0)
    # dentro: as arcadas de colunas (os vãos de arco entre elas) e o altar em dois degraus no fundo
    vaos = []
    lim = (-7.8,) + CONTRAFORTES + (9.8,)
    for a, b in zip(lim, lim[1:]):
        a2, b2 = a + (0 if a == -7.8 else 0.35), b - (0 if b == 9.8 else 0.35)
        vaos.append(((a2 + b2) / 2, (b2 - a2) / 2, 0.4, 4.3, 6.5))
    for s in (-1, 1):
        _parede(m, True, s * 2.45, s * 2.95, -7.8, 9.8, 0.4, 7.0, vaos)
        for y in CONTRAFORTES:
            m.caixa('pedra', (s * 2.7, y, 0.55), (0.95, 0.95, 0.3), chanfro=0, torto=0.006)
            m.caixa('pedra', (s * 2.7, y, 5.3), (0.95, 0.95, 0.22), chanfro=0, torto=0.006)
    m.caixa('pedra', (0, 8.2, 0.5), (4.9, 3.2, 0.2), torto=0.004, chanfro=0)
    m.caixa('pedra', (0, 8.6, 0.7), (4.9, 2.4, 0.2), torto=0.004, chanfro=0)
    return m


def _vitral_moldura(m, pintado=False):
    """O desenho de pedra do vitral (o mainel, a travessa, os dois arquinhos e o quadrifólio no alto). 14/dez (são 11
    janelas): com menos trechos. De 4 lados e mais grossos que o vidro (0,04 m de cada lado): com 3 lados, uma face
    caía no plano do vidro e piscava, e o quadrifólio fino sumia dentro dele. pintado (o vitral inteiro): só o mainel e
    as travessas; os arquinhos e o quadrifólio estão no vidro (_pinta_vitral_alto)."""
    meia, alto, ponta = JANELA[0], JANELA[2] - JANELA[1], JANELA[3] - JANELA[1]
    m.caixa('pedra', (0, 0, alto / 2), (0.09, 0.16, alto), chanfro=0)
    m.caixa('pedra', (0, 0, 1.3), (2 * meia, 0.12, 0.07), chanfro=0)
    if pintado:
        m.caixa('pedra', (0, 0, VIT_Z0), (2 * meia, 0.12, 0.07), chanfro=0)
        return meia, alto, ponta
    for s in (-1, 1):
        arq = _lanceta(s * meia / 2, alto - 0.35, meia / 2 - 0.02, alto - 0.35, alto + 0.05)[1:-1]
        m.tubo('pedra', [Vector((x, 0, z)) for x, z in arq], [0.05] * len(arq), lados=4, fase=PONTA, tampa=False)
    flor = _flor(0.16, 0.06, 4, 12)
    m.tubo('pedra', [Vector((x, 0, (alto + ponta) / 2 + 0.06 + z)) for x, z in flor], [0.05] * len(flor), lados=4, fase=PONTA, tampa=False)
    return meia, alto, ponta


def vitral():
    """O vitral inteiro de uma janela do lado (1,3 x 4,5 m, o pé no peitoril): o vidro aceso e o desenho de pedra.
    14/dez: o vidro é um retângulo um pouco maior que o vão (a sobra fica dentro da parede, que recorta o arco) e a
    textura repete contínua (repete): no arco em leque cada triângulo pegava um pedaço sorteado e os losangos não
    emendavam. Em cima da travessa de cima, o vidro é a estampa com os arquinhos e o quadrifólio pintados."""
    m = Modelo('vitral', semente=63)
    m.repete = True
    meia, alto, ponta = _vitral_moldura(m, pintado=True)
    b = meia + 0.08
    m.perfil('vitral', [(-b, 0), (b, 0), (b, VIT_Z0), (-b, VIT_Z0)], -0.02, 0.02)
    v = m.perfil('vitral', [(-b, VIT_Z0), (b, VIT_Z0), (b, ponta), (-b, ponta)], -0.02, 0.02)
    m.estampar(v, 'vitral-alto', (1, 0, 0), (0, 1, 0), (0, -1, 0))
    return m


def vitral_quebrado():
    """O vitral quebrado pelos corvos: o desenho de pedra inteiro, do vidro só os cacos presos na borda (embaixo e no
    arco), o buraco no meio; os cacos caídos no peitoril, dos dois lados."""
    m = Modelo('vitral-quebrado', semente=65)
    m.repete = True  # os cacos em leque: a textura contínua de um para o outro (como o vitral)
    meia, alto, ponta = _vitral_moldura(m)
    for s, (b0, b1, t0, t1) in ((-1, (0.9, 0.5, 3.0, 3.35)), (1, (0.35, 0.75, 3.3, 2.9))):
        x0, x1 = s * meia, s * 0.05
        dentes = [(x0 + (x1 - x0) * k / 5, (b0 + (b1 - b0) * k / 5) + (0.18 if k % 2 else -0.1)) for k in range(6)]
        baixo = [(x0, 0), (x1, 0)] + list(reversed(dentes))
        cima = [(x0 + (x1 - x0) * k / 5, (t0 + (t1 - t0) * k / 5) + (-0.2 if k % 2 else 0.12)) for k in range(6)]
        arco = [(x, z) for x, z in _lanceta(0, 0, meia, alto, ponta)[1:-1] if x * s >= -1e-4]
        if s < 0:
            arco = list(reversed(arco))
        topo = cima + [(x1, alto)] + list(reversed(arco))[:-1] if s < 0 else cima + [(x1, alto)] + arco[1:]
        for pts in (baixo, topo):
            if s > 0:
                pts = list(reversed(pts))
            m.perfil('vitral', pts, -0.02, 0.02)
    for i in range(7):  # os cacos no peitoril
        x, y = m.sorte.uniform(-meia, meia), m.sorte.choice((-1, 1)) * m.sorte.uniform(0.06, 0.18)
        r = m.sorte.uniform(0.05, 0.1)
        m.perfil('vitral', [(0, 0), (r, r * 0.3), (r * 0.4, r)], -0.005, 0.005, centro=(x, y, 0.01), giro=(90, 0, m.sorte.uniform(0, 360)))
    return m


# ---- o interior da igreja (12/dez, lote 2): peças à parte, cada uma com as suas cópias. A tampa do túmulo corre e o
# crucifixo sai na mão: por isso são modelos separados.
# ---- as estampas (14/dez): o entalhe e o bordado pintados na face, em vez de 3D
def _dentro(pts, x, z):
    """O ponto (x, z) está dentro do polígono?"""
    d = False
    for (x0, z0), (x1, z1) in zip(pts, pts[1:] + pts[:1]):
        if (z0 > z) != (z1 > z) and x < x0 + (z - z0) * (x1 - x0) / (z1 - z0):
            d = not d
    return d


def _entalhe(img, nome, linhas, T, painel=None):
    """O entalhe na madeira: o sulco escuro por cada linha (x z do modelo) e a beirada de baixo dele clara (a luz de
    cima); o painel, se der, fica rebaixado: liso (dois tons, o veio só) e com a sombra da borda de cima."""
    h, w = len(img), len(img[0])
    fundo = set()
    if painel:
        for r in range(h):
            for c in range(w):
                x, z = _do_pixel(nome, c + 0.5, r + 0.5)
                if _dentro(painel, x, z):
                    fundo.add((c, r))
                    img[r][c] = T[2] if sum(img[r][c]) > sum(T[2]) else T[1]
    sulco = set()
    for pts in linhas:
        for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
            for i in range(41):
                c, r = no_pixel(nome, x0 + (x1 - x0) * i / 40, z0 + (z1 - z0) * i / 40)
                if 0 <= c < w and 0 <= r < h:
                    sulco.add((int(c), int(r)))
    for c, r in sulco:
        img[r][c] = T[0]
        if r + 1 < h and (c, r + 1) not in sulco:
            img[r + 1][c] = T[0] if (c, r + 1) in fundo else T[5]  # dentro do painel, a sombra da borda; fora, a luz


def _do_pixel(nome, c, r):
    """O contrário de no_pixel: o ponto do modelo (u, z) no pixel (coluna, linha a partir de cima)."""
    x0, z0 = no_pixel(nome, 0, 0)
    x1, z1 = no_pixel(nome, 1, 1)
    return (c - x0) / (x1 - x0), (r - z0) / (z1 - z0)


def _pinta_cabeceira():
    """A cabeceira do banco: a madeira, o arquinho gótico rebaixado e o trevo, entalhados."""
    img = texturas.madeira(random.Random(171))
    T = texturas._tons((0.36, 0.25, 0.17), 6, 0.45, 1.35)
    arq = _lanceta(0.12, 0.12, 0.12, 0.34, 0.54, n=6)  # pintado: a curva lisa não custa nada
    _entalhe(img, 'banco-cabeceira', [arq + arq[:1], [(0.16 + x, 0.72 + z) for x, z in _flor(0.07, 0.025, 3, 12)]], T, painel=arq)
    return img


estampa('banco-cabeceira', cel=(0, 3), tam=(1, 1), u=(-0.26, 0.52), v=(0, 1.12), pintar=_pinta_cabeceira)


def banco_igreja():
    """O banco de igreja (1,6 m; o assento olha para -y): o assento, o encosto inclinado, o corrimão de cima e o
    genuflexório de trás; as cabeceiras góticas. 14/dez (o celular, são 21): 666 -> uns 100 triângulos. Caixas retas,
    sem a grade do mundo e sem as faces escondidas; o trevo e o arquinho entalhados viram a estampa da cabeceira."""
    m = Modelo('banco-igreja', semente=71)
    m.cortar = False
    L = 1.6
    v = m.caixa('madeira', (0, 0, 0.46), (L, 0.42, 0.06), chanfro=0, torto=0.004)
    m.tirar(v, (1, 0, 0), (-1, 0, 0))  # as pontas entram nas cabeceiras
    v = m.caixa('madeira', (0, 0.2, 0.8), (L, 0.06, 0.52), giro=(-8, 0, 0), chanfro=0, torto=0.004)
    m.tirar(v, (1, 0, 0), (-1, 0, 0))
    m.caixa('madeira', (0, 0.25, 1.07), (L + 0.04, 0.1, 0.06), chanfro=0)
    m.caixa('madeira', (0, 0.45, 0.14), (L - 0.12, 0.14, 0.06), chanfro=0)  # o genuflexório de quem senta atrás
    cab = [(-0.26, 0), (0.52, 0), (0.52, 0.2), (0.3, 0.2), (0.3, 0.95), (0.2, 1.12), (0.1, 1.02), (-0.05, 0.62), (-0.26, 0.58)]
    for s in (-1, 1):
        v = m.perfil('madeira', cab, -(s * 0.8 + 0.03), -(s * 0.8 - 0.03), giro=(0, 0, 90), torto=0.004)
        m.tirar(v, (0, 0, -1))
        m.estampar(v, 'banco-cabeceira', (0, 1, 0), (1, 0, 0), (-1, 0, 0))
    return m


def _corvo(m, cx, cz, y0, y1, vira=1):
    """O corvo em relevo (o perfil de lado, pousado; vira = -1 olha para a esquerda) e o galho onde pousa."""
    pts = [(-0.17, -0.06), (-0.08, -0.04), (0.02, -0.08), (0.1, -0.06), (0.12, 0.02), (0.1, 0.08), (0.14, 0.1), (0.21, 0.09),
           (0.14, 0.13), (0.1, 0.15), (0.05, 0.13), (0.0, 0.06), (-0.1, 0.04)]
    pts = [(cx + vira * x, cz + z) for x, z in pts]
    m.perfil('pedra', pts if vira > 0 else list(reversed(pts)), y0, y1)
    m.caixa('pedra', (cx, (y0 + y1) / 2, cz - 0.1), (0.36, abs(y1 - y0), 0.025), chanfro=0)


def tumulo():
    """O túmulo do Mestre (2,6 x 1,4 m; a frente é -y): oco, com o forro de pano amarrotado dentro e a borda onde a
    tampa assenta; na frente, as pilastras com os pináculos, os três arcos com os dois corvos e o quadrifólio no meio;
    as velas nas quinas."""
    m = Modelo('tumulo', semente=73)
    m.caixa('pedra', (0, 0, 0.075), (2.9, 1.7, 0.15), facetas=1, torto=0.006)
    m.caixa('pedra-musgo', (0, 0, 0.2), (2.6, 1.4, 0.1), chanfro=0, torto=0.004)
    for s in (-1, 1):
        m.caixa('pedra', (0, s * 0.55, 0.62), (2.4, 0.16, 0.74), chanfro=0, torto=0.003)
        m.caixa('pedra', (s * 1.12, 0, 0.62), (0.16, 0.94, 0.74), chanfro=0, torto=0.003)
        m.caixa('pedra', (0, s * 0.6, 1.02), (2.5, 0.14, 0.08), chanfro=0)
        m.caixa('pedra', (s * 1.18, 0, 1.02), (0.14, 1.06, 0.08), chanfro=0)
        q = _flor(0.12, 0.05, 4, 16)
        m.tubo('pedra', [Vector((s * 1.215, x, 0.62 + z)) for x, z in q], [0.022] * len(q), lados=3, tampa=False)
    m.caixa('pedra', (0, 0, 0.5), (2.1, 0.95, 0.1), chanfro=0)
    m.caixa('tecido', (0, 0, 0.58), (2.06, 0.92, 0.06), facetas=1, torto=0.025)
    y = -0.64
    for x in (-1.15, -0.39, 0.39, 1.15):
        m.caixa('pedra', (x, y, 0.62), (0.11, 0.06, 0.74), chanfro=0)
        m.tubo('pedra', [Vector((x, y, 1.06)), Vector((x, y, 1.17))], [0.045, 0.005], lados=4, fase=PONTA)
    for cx in (-0.77, 0.0, 0.77):
        arq = _lanceta(cx, 0.3, 0.31, 0.56, 0.94)
        m.tubo('pedra', [Vector((x, y - 0.005, z)) for x, z in arq], [0.025] * len(arq), lados=4, tampa=False)
    _corvo(m, -0.77, 0.55, y - 0.03, y + 0.01, vira=-1)
    _corvo(m, 0.77, 0.55, y - 0.03, y + 0.01)
    q = _flor(0.13, 0.05, 4, 16)
    m.tubo('pedra', [Vector((x, y - 0.01, 0.6 + z)) for x, z in q], [0.025] * len(q), lados=3, tampa=False)
    for s in (-1, 1):
        for i, (dx, dy, h) in enumerate(((0.0, 0.0, 0.3), (0.13, 0.08, 0.2), (-0.05, 0.14, 0.14))):
            _vela(m, s * (1.32 - dx), -0.72 + dy, 0.15, h)
    return m


def tumulo_tampa():
    """A tampa do túmulo (o pé em z = 0, assenta na borda): a laje e, deitada nela, a figura de pedra de capuz com as
    mãos cruzadas no peito (a cabeça em +x); os remates em ponta nas cabeceiras."""
    m = Modelo('tumulo-tampa', semente=75)
    m.caixa('pedra', (0, 0, 0.08), (2.56, 1.26, 0.16), facetas=1, torto=0.005)
    m.caixa('pedra', (0, 0, 0.18), (2.3, 1.0, 0.05), chanfro=0)
    m.tubo('pedra', [Vector((-1.0, 0, 0.27)), Vector((-0.6, 0, 0.31)), Vector((0.1, 0, 0.35)), Vector((0.6, 0, 0.35))],
           [0.16, 0.21, 0.25, 0.22], lados=6, torto=0.012)
    for s in (-1, 1):  # as dobras do manto, caindo dos lados
        m.tubo('pedra', [Vector((-0.95, s * 0.2, 0.22)), Vector((-0.2, s * 0.26, 0.24)), Vector((0.5, s * 0.24, 0.26))], [0.05, 0.07, 0.05], lados=4, torto=0.01)
        m.tubo('pedra', [Vector((-1.08, s * 0.08, 0.3)), Vector((-1.12, s * 0.08, 0.44))], [0.06, 0.035], lados=4)  # os pés
        m.tubo('pedra', [Vector((0.12, s * 0.2, 0.48)), Vector((0.36, -s * 0.06, 0.6))], [0.06, 0.045], lados=5)  # os braços cruzados
        m.perfil('pedra', [(-0.16, 0), (0.16, 0), (0, 0.24)], -0.05, 0.05, centro=(s * 1.16, 0, 0.2), giro=(0, 0, 90))
    m.esfera('pedra', (0.8, 0, 0.4), 0.18, torto=0.01)  # o capuz
    m.tubo('pedra', [Vector((0.62, 0, 0.38)), Vector((0.98, 0, 0.45))], [0.21, 0.1], lados=6, torto=0.01)
    return m


def crucifixo():
    """O crucifixo dourado (0,6 m, em pé no plano xz, o pé em z = 0): as hastes, as quatro pontas em flor e o medalhão no
    cruzamento, com a pedra acesa."""
    m = Modelo('crucifixo', semente=77)
    m.caixa('ouro', (0, 0, 0.3), (0.07, 0.06, 0.6), chanfro=0.008)
    m.caixa('ouro', (0, 0, 0.42), (0.38, 0.06, 0.07), chanfro=0.008)
    flor = [(0, -0.03), (0.055, 0.02), (0.035, 0.05), (0.05, 0.09), (0, 0.075), (-0.05, 0.09), (-0.035, 0.05), (-0.055, 0.02)]
    for x, z, ang in ((0, 0.6, 0), (0, 0.0, 180), (0.19, 0.42, 90), (-0.19, 0.42, -90)):
        m.perfil('ouro', flor, -0.034, 0.034, centro=(x, 0, z), giro=(0, ang, 0))
    m.tubo('ouro', [Vector((0, -0.045, 0.42)), Vector((0, 0.045, 0.42))], [0.065, 0.065], lados=8)
    m.esfera('luz', (0, -0.05, 0.42), 0.032)
    m.esfera('luz', (0, 0.05, 0.42), 0.032)
    return m


LIS = ([(0, 0.17), (-0.045, 0.07), (-0.03, -0.02), (0.03, -0.02), (0.045, 0.07)],  # a flor-de-lis (x z, o meio em 0)
       [(0.03, 0.0), (0.08, -0.05), (0.15, -0.04), (0.16, 0.06), (0.1, 0.1)],
       [(-0.03, 0.0), (-0.1, 0.1), (-0.16, 0.06), (-0.15, -0.04), (-0.08, -0.05)],
       [(-0.09, -0.04), (-0.09, -0.08), (0.09, -0.08), (0.09, -0.04)],
       [(-0.03, -0.08), (-0.06, -0.16), (0.06, -0.16), (0.03, -0.08)])


def _pinta_estandarte():
    """O pano do estandarte: o vermelho velho, a faixa clara em cima e a flor-de-lis bordada no meio (o claro em cima, a
    sombra embaixo de cada uma)."""
    t = texturas.tecido(random.Random(179))
    img = [list(l) for l in t] + [list(l) for l in t]
    M = texturas._tons((0.74, 0.72, 0.72), 6, 0.6, 1.18)
    h, w = len(img), len(img[0])
    lis = [[(x, 1.0 + z) for x, z in p] for p in LIS]

    def bordado(c, r):
        if not (0 <= c < w and 0 <= r < h):
            return False
        x, z = _do_pixel('estandarte', c + 0.5, r + 0.5)
        return 1.46 <= z <= 1.5 or any(_dentro(p, x, z) for p in lis)
    marca = [[bordado(c, r) for c in range(w)] for r in range(h)]
    for r in range(h):
        for c in range(w):
            if marca[r][c]:
                img[r][c] = M[5] if r == 0 or not marca[r - 1][c] else M[1] if r + 1 == h or not marca[r + 1][c] else M[3]
            elif r > 0 and marca[r - 1][c]:
                img[r][c] = tuple(k * 0.55 for k in img[r][c])  # a sombra do bordado no pano
    return img


estampa('estandarte', cel=(1, 3), tam=(1, 2), u=(-0.35, 0.35), v=(0, 1.6), pintar=_pinta_estandarte)


def estandarte():
    """O estandarte (0,7 x 1,6 m, o pé em z = 0): a vara de ferro, o pano vermelho com a barra rasgada embaixo; a faixa e
    a flor-de-lis clara pintadas dos dois lados (14/dez: eram 3D; 324 -> uns 60 triângulos)."""
    m = Modelo('estandarte', semente=79)
    m.cortar = False
    m.tubo('ferro', [Vector((-0.45, 0, 1.62)), Vector((0.45, 0, 1.62))], [0.022, 0.022], lados=4, tampa=False)
    for s in (-1, 1):
        m.caixa('ferro', (s * 0.47, 0, 1.62), (0.06, 0.06, 0.06), giro=(45, 0, 45), chanfro=0)
    rasgo = [(-0.35 + 0.7 * i / 6, (0.06 if i % 2 else 0.28) + 0.08 * m.sorte.random() + (0.25 if i == 4 else 0)) for i in range(7)]
    v = m.perfil('tecido', [(0.35, 1.6), (-0.35, 1.6)] + rasgo, -0.012, 0.012, torto=0.006)
    m.estampar(v, 'estandarte', (1, 0, 0), (0, 1, 0), (0, -1, 0))
    return m


def arandela():
    """A arandela de ferro (presa na parede em y = 0, sai para -y; o meio da placa em z = 0): a placa, o braço curvo, o
    copo e a vela acesa."""
    m = Modelo('arandela', semente=81)
    m.caixa('ferro', (0, -0.02, 0), (0.12, 0.04, 0.3), chanfro=0.006)
    m.tubo('ferro', [Vector((0, -0.04, -0.08)), Vector((0, -0.18, -0.06)), Vector((0, -0.26, 0.02)), Vector((0, -0.28, 0.1))], [0.018] * 4, lados=4)
    m.tubo('ferro', [Vector((0, -0.28, 0.1)), Vector((0, -0.28, 0.15))], [0.05, 0.07], lados=6)
    _vela(m, 0, -0.28, 0.15, 0.17)
    return m


def tapete():
    """O tapete do corredor (1 x 14 m, ao longo de y): o pano vermelho com dois buracos, as pontas desfiadas."""
    m = Modelo('tapete', semente=83)
    for a, b, c, d in ((-7.0, -2.6, -0.5, 0.5), (-2.6, -1.9, -0.5, -0.12), (-2.6, -1.9, 0.26, 0.5), (-1.9, 3.4, -0.5, 0.5),
                       (3.4, 4.3, -0.5, 0.02), (4.3, 7.0, -0.5, 0.5)):
        m.caixa('tecido', ((c + d) / 2, (a + b) / 2, 0.008), (d - c, b - a, 0.016), chanfro=0, torto=0.003)
    for y in (-7.0, 7.0):
        for k in range(9):
            x = -0.45 + k * 0.1125
            m.caixa('tecido', (x, y + math.copysign(0.05, y), 0.006), (0.04, 0.1, 0.012), giro=(0, 0, m.sorte.uniform(-20, 20)), chanfro=0)
    return m


def velas_chao():
    """As velas no chão: a poça de cera e cinco velas de alturas diferentes."""
    m = Modelo('velas-chao', semente=85)
    m.tubo('cera', [Vector((0, 0, 0)), Vector((0, 0, 0.03))], [0.24, 0.2], lados=7, torto=0.01)
    for x, y, h in ((0, 0, 0.34), (0.12, 0.06, 0.22), (-0.1, 0.08, 0.17), (0.04, -0.12, 0.13), (-0.13, -0.06, 0.27)):
        _vela(m, x, y, 0.03, h)
    return m


def entulho_pedra():
    """As pedras caídas: seis blocos lascados de tamanhos diferentes, uns sobre os outros."""
    m = Modelo('entulho-pedra', semente=87)
    for i in range(6):
        a, r = m.sorte.uniform(0, math.tau), m.sorte.uniform(0, 0.5)
        t = m.sorte.uniform(0.15, 0.42)
        m.caixa('blocos' if i % 2 else 'pedra', (math.cos(a) * r, math.sin(a) * r, t * 0.35 + (0.15 if i == 5 else 0)),
                (t * 1.3, t, t * 0.7), giro=(m.sorte.uniform(-15, 15), m.sorte.uniform(-15, 15), m.sorte.uniform(0, 90)), facetas=1, torto=0.03)
    return m


# ---- o jardim em volta da igreja (12/dez, lote 3; a folha das peças do jardim): os arbustos, a roseira, o canteiro, a
# cerca viva em peças que se encaixam (2 m), o chafariz, as estátuas, o banco, o bebedouro, o arco de rosas, o poste e o
# meio-fio. A frente é -y.
def _moita(m, raio, blocos, fam='folhas'):
    """Um arbusto (14/dez, a pedido: mais quadrado): blocos de folhas tortos, o maior no meio e os menores encostados,
    mais altos ou mais baixos (eram 5 a 7 bolas facetadas: 100 a 140 triângulos; agora uns 10 por bloco). Os raminhos de
    folhas que balançam saem da superfície no jogo (src/dev/prototipo/galhos.ts): o contorno solto vem deles."""
    m.cortar = False
    m.tirar(m.caixa(fam, (0, 0, raio * 0.7), (raio * 1.7, raio * 1.5, raio * 1.4), giro=(0, 0, m.sorte.uniform(0, 90)),
                    chanfro=0, torto=raio * 0.1), (0, 0, -1))
    for i in range(blocos - 1):
        a = i / max(1, blocos - 1) * math.tau + m.sorte.uniform(-0.4, 0.4)
        r = raio * m.sorte.uniform(0.55, 0.7)
        h = r * m.sorte.uniform(1.2, 1.8)
        m.tirar(m.caixa(fam, (math.cos(a) * raio * 0.6, math.sin(a) * raio * 0.6, h / 2), (r * 1.4, r * 1.4, h),
                        giro=(0, 0, m.sorte.uniform(0, 90)), chanfro=0, torto=r * 0.1), (0, 0, -1))


def arbusto():
    m = Modelo('arbusto', semente=91)
    _moita(m, 0.55, 3)
    return m


def arbusto_pequeno():
    m = Modelo('arbusto-pequeno', semente=93)
    _moita(m, 0.36, 1)
    return m


def arbusto_flores():
    """O arbusto com as flores brancas espalhadas pela copa: 14/dez, pintadas nas folhas (eram 15 flores em 3D)."""
    m = Modelo('arbusto-flores', semente=95)
    _moita(m, 0.48, 2, fam='folhas-flores')
    return m


# ---- as flores em planos (14/dez, a pedido: eram bolas e cones, 3D): o desenho pintado numa estampa com recorte (o
# vazio é transparente: o jogo descarta), em planos cruzados que balançam, como a grama e os raminhos
def _tela(nome, fundo):
    """A estampa vazia: transparente (o 4º número 0), com a cor do fundo no vazio (a borda do recorte não clareia)."""
    e = ESTAMPAS_TAM[nome]
    return [[(*fundo, 0.0) for _ in range(e[0] * 32)] for _ in range(e[1] * 32)]


def _px(img, nome, x, z, cor):
    c, r = no_pixel(nome, x, z)
    if 0 <= int(r) < len(img) and 0 <= int(c) < len(img[0]):
        img[int(r)][int(c)] = (*cor, 1.0)


def _traco(img, nome, pts, cor, passos=80):
    """Uma linha de 1 pixel pelos pontos (x z), curva se forem 3 (a curva de Bézier)."""
    for i in range(passos + 1):
        t = i / passos
        if len(pts) == 3:
            (x0, z0), (x1, z1), (x2, z2) = pts
            x, z = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * x1 + t * t * x2, (1 - t) ** 2 * z0 + 2 * (1 - t) * t * z1 + t * t * z2
        else:
            (x0, z0), (x1, z1) = pts
            x, z = x0 + (x1 - x0) * t, z0 + (z1 - z0) * t
        _px(img, nome, x, z, cor(t) if callable(cor) else cor)


ESTAMPAS_TAM = {'roseira': (2, 2), 'lirios': (2, 1)}
CASCA = ((0.13, 0.08, 0.06), (0.22, 0.14, 0.09))
FOLHA = ((0.1, 0.2, 0.08), (0.17, 0.3, 0.11), (0.26, 0.4, 0.15))


def _pinta_roseira():
    """A roseira seca: sete galhos escuros saindo do pé, com espinhos e umas folhas, e as rosas vermelhas nas pontas
    (as pétalas em três tons, o miolo escuro e a sépala verde embaixo)."""
    img, s = _tela('roseira', CASCA[0]), random.Random(301)
    ROSA = ((0.3, 0.02, 0.05), (0.58, 0.05, 0.08), (0.8, 0.15, 0.14))
    pontas = []
    for i in range(7):
        a = -0.5 + i / 6 + s.uniform(-0.06, 0.06)
        h = s.uniform(0.75, 1.25) if abs(a) < 0.35 else s.uniform(0.55, 0.95)
        pts = [(s.uniform(-0.03, 0.03), 0.0), (a * 0.25, h * 0.55), (a * 0.62, h)]
        _traco(img, 'roseira', pts, lambda t: CASCA[t > 0.3])
        if i in (2, 3, 4):  # os do meio, mais grossos no pé
            _traco(img, 'roseira', [(pts[0][0] + 0.022, 0.0), (pts[1][0] + 0.02, pts[1][1] * 0.6)], CASCA[0])
        for k in range(3):  # os espinhos e as folhas pelo galho
            t = 0.35 + k * 0.2 + s.uniform(-0.05, 0.05)
            x = (1 - t) ** 2 * pts[0][0] + 2 * (1 - t) * t * pts[1][0] + t * t * pts[2][0]
            z = (1 - t) ** 2 * pts[0][1] + 2 * (1 - t) * t * pts[1][1] + t * t * pts[2][1]
            lado = s.choice((-1, 1))
            if s.random() < 0.5:
                _px(img, 'roseira', x + lado * 0.022, z + 0.01, CASCA[1])
            else:
                for dx, dz, f in ((1, 0, 1), (2, 1, 2), (1, 1, 0), (2, 0, 1)):
                    _px(img, 'roseira', x + lado * dx * 0.022, z + dz * 0.022, FOLHA[f])
        pontas.append(pts[2])
    for x, z in [p for i, p in enumerate(pontas) if i % 3 != 1]:
        _px(img, 'roseira', x, z, FOLHA[1])  # a sépala
        for dx in range(-3, 4):
            for dz in range(-2, 4):
                d = math.hypot(dx, dz - 1)
                if d > 2.8:
                    continue
                tom = ROSA[0] if d < 0.9 else ROSA[2] if dz >= 2 and dx <= 0 else ROSA[1]
                _px(img, 'roseira', x + dx * 0.022, z + 0.03 + dz * 0.022, tom)
    return img


def _pinta_lirios():
    """Os lírios do canteiro: as hastes, as folhas compridas e os tufos verdes, as trombetas brancas viradas para o
    lado com o miolo amarelo."""
    img, s = _tela('lirios', FOLHA[0]), random.Random(303)
    BRANCO = ((0.66, 0.64, 0.6), (0.86, 0.84, 0.8), (0.97, 0.96, 0.92))
    for i in range(6):  # os tufos baixos
        x = -0.6 + i * 0.24 + s.uniform(-0.04, 0.04)
        for k in range(4):
            _traco(img, 'lirios', [(x, 0.17), (x + s.uniform(-0.08, 0.08), 0.17 + s.uniform(0.06, 0.14))], FOLHA[k % 3])
    for i in range(5):
        x, h, lado = -0.5 + i * 0.25 + s.uniform(-0.03, 0.03), s.uniform(0.32, 0.52), (-1, 1)[i % 2]
        for k in (-1, 1):  # as folhas compridas
            _traco(img, 'lirios', [(x, 0.17), (x + k * 0.05, 0.3), (x + k * 0.16, 0.36 + s.uniform(0, 0.1))], lambda t: FOLHA[1 + (t > 0.5)])
        topo = (x + lado * 0.02, 0.17 + h)
        _traco(img, 'lirios', [(x, 0.17), topo], FOLHA[1])
        for j in range(6):  # a trombeta: abre do topo da haste para o lado
            for dz in range(-(j // 2), j // 2 + 1):
                tom = BRANCO[0] if dz < 0 else BRANCO[2] if dz == j // 2 and j > 1 else BRANCO[1]
                _px(img, 'lirios', topo[0] + lado * (j + 1) * 0.02, topo[1] + 0.02 + dz * 0.019, tom)
        _px(img, 'lirios', topo[0] + lado * 0.04, topo[1] + 0.02, (0.9, 0.74, 0.3))
    return img


estampa('roseira', cel=(6, 4), tam=ESTAMPAS_TAM['roseira'], u=(-0.7, 0.7), v=(0.0, 1.4), pintar=_pinta_roseira)
estampa('lirios', cel=(0, 6), tam=ESTAMPAS_TAM['lirios'], u=(-0.66, 0.66), v=(0.17, 0.77), pintar=_pinta_lirios)


def _cartao(m, nome, centro, eixo, larg, z0, z1, fam='folhas', local=False, salto=0, recorte=False):
    """Um plano em pé com a estampa (sem espessura: o jogo desenha os dois lados), largo ao longo do eixo (x y). O u
    da estampa é a posição ao longo do eixo, contada da origem do modelo: o plano mostra o pedaço do desenho que fica
    no lugar dele; local = contada do centro (a chama: a mesma em todas as velas). salto: o tempo da chama
    (_uv_da_estampa). recorte: no material recorte (num modelo que não é todo recortado, a igreja). Fora da grade do
    mundo (de_tubo): o corte tiraria a estampa."""
    e = Vector((eixo[0], eixo[1], 0)).normalized()
    c = Vector(centro)
    vs = [m.bm.verts.new(c + e * k * larg / 2 + Vector((0, 0, z))) for k, z in ((-1, z0), (1, z0), (1, z1), (-1, z1))]
    f = m.bm.faces.new(vs)
    m._acabar(vs, fam, 0, 0)
    m.de_tubo.update(vs)
    m.estampas[f] = (nome, e, c if local else None, salto)
    if recorte:
        m.recortes.add(f)


# ---- as velas em planos (14/dez, a pedido: eram tubos de cera com a chama em cone): o corpo pintado com a cera escorrida
# e a chama em dois quadros, que o jogo troca (ar.ts, brilho: CELULA_CHAMA)
CERA = ((0.62, 0.55, 0.42), (0.78, 0.71, 0.55), (0.88, 0.82, 0.66), (0.95, 0.91, 0.78))


def _pinta_vela():
    """O corpo da vela (64 px por metro, contado do alto dela: o escorrido fica sempre em cima): as beiradas na sombra,
    o claro de um lado, a borda de cima e os pingos que descem."""
    img, s = [], random.Random(311)
    for r in range(32):
        linha = []
        for c in range(32):
            x, z = _do_pixel('vela', c + 0.5, r + 0.5)
            tom = 0 if abs(x) > 0.033 else 1 if x > 0.012 else 3 if -0.02 < x < -0.008 else 2
            linha.append(CERA[tom])
        img.append(linha)
    for c in range(32):
        x, _ = _do_pixel('vela', c + 0.5, 0)
        if abs(x) < 0.05:
            img[0][c] = CERA[3]  # a borda de cima
            img[1][c] = CERA[2] if abs(x) < 0.033 else CERA[1]
            if s.random() < 0.4:  # um pingo
                for r in range(2, 2 + s.randint(2, 7)):
                    img[r][c] = CERA[3] if r % 3 else CERA[2]
    return img


def _pinta_chama(quadro):
    """A chama (em dois quadros: o segundo mais alta e torta para o lado): a beirada laranja, o amarelo por dentro, o
    miolo quase branco embaixo e o pavio escuro; o resto vazio (o recorte)."""
    img = [[(1.0, 0.55, 0.15, 0.0) for _ in range(32)] for _ in range(32)]
    alto, torto = (0.1, 0.0) if quadro == 0 else (0.115, 0.012)
    for r in range(32):
        for c in range(32):
            x, z = _do_pixel('chama' if quadro == 0 else 'chama2', c + 0.5, r + 0.5)
            if z < 0.012:
                if abs(x) < 0.005 and z > -0.001:
                    img[r][c] = (0.08, 0.06, 0.05, 1.0)  # o pavio
                continue
            t = (z - 0.012) / alto
            if t > 1:
                continue
            meia = 0.022 * math.sin(math.pi * min(1.0, t * 1.6) ** 0.7) * (1 - t) ** 0.6 + 0.004
            d = abs(x - torto * t * t) / meia
            if d > 1:
                continue
            cor = (1.0, 0.95, 0.75) if d < 0.45 and t < 0.35 else (1.0, 0.82, 0.35) if d < 0.7 and t < 0.75 else (1.0, 0.5, 0.12)
            img[r][c] = (*cor, 1.0)
    return img


estampa('vela', cel=(4, 4), tam=(1, 1), u=(-0.25, 0.25), v=(-0.5, 0.0), pintar=_pinta_vela)
estampa('chama', cel=(2, 6), tam=(1, 1), u=(-0.125, 0.125), v=(-0.02, 0.23), pintar=lambda: _pinta_chama(0))
estampa('chama2', cel=(3, 6), tam=(1, 1), u=(-0.125, 0.125), v=(-0.02, 0.23), pintar=lambda: _pinta_chama(1))


def roseira():
    """A roseira morta (14/dez: era 3D, galhos de 3 lados e as rosas em bolas, uns 220 triângulos): três planos
    cruzados com a roseira pintada (6 triângulos)."""
    m = Modelo('roseira', semente=97)
    m.cortar = False
    for k in range(3):
        a = k * math.pi / 3 + 0.3
        _cartao(m, 'roseira', (0, 0, 0), (math.cos(a), math.sin(a)), 1.4, 0, 1.4)
    return m


def canteiro():
    """O canteiro (1,6 x 0,8 m): a borda de blocos, a terra, os lírios brancos com as folhas compridas e os tufos.
    14/dez: a borda em blocos retos, a terra só por cima; os lírios e os tufos pintados em seis planos (dois de
    comprido em cada fileira, em metades, e dois de través), 96 triângulos, quase todos da borda (eram 764)."""
    m = Modelo('canteiro', semente=99)
    for s in (-1, 1):
        m.tirar(m.caixa('blocos', (0, s * 0.33, 0.11), (1.6, 0.14, 0.22), chanfro=0, torto=0.006), (0, 0, -1))
        m.tirar(m.caixa('blocos', (s * 0.73, 0, 0.11), (0.14, 0.52, 0.22), chanfro=0, torto=0.006), (0, 0, -1), (0, 1, 0), (0, -1, 0))
    m.tirar(m.caixa('terra', (0, 0, 0.1), (1.32, 0.52, 0.14), chanfro=0), (0, 0, -1), (1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0))
    for y in (-0.1, 0.1):  # cada plano com no máximo 1 m (o maior seria partido e perderia a estampa)
        for x in (-0.33, 0.33):
            _cartao(m, 'lirios', (x, y, 0), (1, 0), 0.66, 0.17, 0.77)
    for x in (-0.36, 0.36):
        _cartao(m, 'lirios', (x, 0, 0), (0, 1), 0.5, 0.17, 0.77)
    return m


def _base_cerca(m, x0, x1, y=0.0, falha=()):
    """A base de pedra da cerca viva (de x0 a x1): 14/dez, um bloco reto só (eram blocos de 0,5 m facetados); falha =
    os pedaços de 0,5 m que faltam (a base fica em pedaços)."""
    n = max(1, round((x1 - x0) / 0.5))
    w = (x1 - x0) / n
    k = 0
    while k < n:
        if k in falha:
            k += 1
            continue
        fim = k
        while fim + 1 < n and fim + 1 not in falha:
            fim += 1
        m.tirar(m.caixa('pedra-musgo', (x0 + w * (k + fim + 1) / 2, y, 0.12), (w * (fim - k + 1) - 0.02, 0.66, 0.24), chanfro=0, torto=0.008), (0, 0, -1))
        k = fim + 1


def _tufo(m, centro, r):
    """Um tufo de folhas (14/dez, a pedido: as bolas de 20 triângulos viraram bloquinhos de 10, virados a 45°)."""
    m.tirar(m.caixa('folhas', centro, (r * 1.5, r * 1.5, r * 1.3), giro=(0, 0, 45 + m.sorte.uniform(-15, 15)),
                    chanfro=0, torto=r * 0.12), (0, 0, -1))


def _sebe(m, x0, x1, z0, z1, y=0.0):
    """Um bloco de cerca viva podada (folhas), um pouco torto, com os tufos no alto (14/dez: sem as facetas)."""
    m.tirar(m.caixa('folhas', ((x0 + x1) / 2, y, (z0 + z1) / 2), (x1 - x0, 0.56, z1 - z0), chanfro=0, torto=0.03), (0, 0, -1))
    for k in range(max(1, int((x1 - x0) / 0.7))):
        x = x0 + (k + 0.5) * (x1 - x0) / max(1, int((x1 - x0) / 0.7))
        _tufo(m, (x + m.sorte.uniform(-0.1, 0.1), y + m.sorte.uniform(-0.1, 0.1), z1 - 0.06), 0.2)


def cerca_viva():
    """A cerca viva reta (2 m, ao longo de x): a base de pedra e a sebe de 1,3 m."""
    m = Modelo('cerca-viva', semente=101)
    _base_cerca(m, -1, 1)
    _sebe(m, -1, 1, 0.24, 1.55)
    return m


def cerca_viva_arco():
    """A cerca viva com a passagem em arco (2,4 m): a sebe dos lados e o arco de folhas por cima."""
    m = Modelo('cerca-viva-arco', semente=103)
    _base_cerca(m, -1.2, -0.6)
    _base_cerca(m, 0.6, 1.2)
    _parede(m, False, -0.28, 0.28, -1.2, 1.2, 0.24, 2.3, [(0, 0.6, 0.24, 1.6, 2.1)], fam='folhas')
    for x in (-0.85, -0.4, 0.0, 0.4, 0.85):
        _tufo(m, (x, m.sorte.uniform(-0.08, 0.08), 2.26), 0.22)
    return m


def cerca_viva_canto():
    """O canto da cerca viva: duas sebes de 1 m, uma em x e outra em y, que se encontram na quina (0, 0)."""
    m = Modelo('cerca-viva-canto', semente=105)
    _base_cerca(m, -0.33, 1)
    _sebe(m, -0.28, 1, 0.24, 1.55)
    m.tirar(m.caixa('pedra-musgo', (0, 0.66, 0.12), (0.66, 1.0, 0.24), chanfro=0, torto=0.008), (0, 0, -1))
    m.tirar(m.caixa('folhas', (0, 0.66, 0.9), (0.56, 1.0, 1.31), chanfro=0, torto=0.03), (0, 0, -1))
    _tufo(m, (0, 0.7, 1.5), 0.2)
    return m


def cerca_viva_quebrada():
    """A cerca viva falhada (2 m): um pedaço inteiro, um baixo, o buraco entre eles e um bloco da base caído."""
    m = Modelo('cerca-viva-quebrada', semente=107)
    _base_cerca(m, -1, 1, falha=(2,))
    _sebe(m, -1, -0.15, 0.24, 1.55)
    _sebe(m, 0.45, 1, 0.24, 0.95)
    _tufo(m, (0.15, 0.05, 0.35), 0.2)
    m.caixa('pedra-musgo', (0.2, -0.55, 0.1), (0.45, 0.6, 0.2), giro=(8, 0, 25), chanfro=0, torto=0.02)
    return m


def cerca_viva_pilar():
    """O pilar de cerca viva (0,6 m), mais alto: o ponto de encontro das sebes, o fim de uma fileira."""
    m = Modelo('cerca-viva-pilar', semente=109)
    m.tirar(m.caixa('pedra-musgo', (0, 0, 0.14), (0.72, 0.72, 0.28), chanfro=0, torto=0.008), (0, 0, -1))
    m.tirar(m.caixa('folhas', (0, 0, 1.03), (0.62, 0.62, 1.5), chanfro=0, torto=0.03), (0, 0, -1))
    _tufo(m, (0, 0, 1.78), 0.25)
    return m


CHAFARIZ_R = 1.6  # o raio da bacia (até a quina dos 8 lados)
CHAFARIZ_LADO = 2 * CHAFARIZ_R * math.sin(math.pi / 8)


def _pinta_chafariz():
    """Um lado da bacia do chafariz: os blocos de pedra e o quadrifólio entalhado no meio (a estampa cobre 1,2 m de
    altura para o pixel ficar quadrado; a parede usa a faixa do meio, de 0 a 0,6 m)."""
    img = texturas.blocos(random.Random(181))
    T = texturas._tons((0.35, 0.33, 0.40), 6, 0.62, 1.28)
    _entalhe(img, 'chafariz-lado', [[(x, 0.32 + z) for x, z in _flor(0.12, 0.05, 4, 16)]], T)
    return img


estampa('chafariz-lado', cel=(2, 3), tam=(1, 1), u=(-CHAFARIZ_LADO / 2, CHAFARIZ_LADO / 2), v=(-0.3, 0.9), pintar=_pinta_chafariz)


def chafariz():
    """O chafariz (3,2 m): a bacia de 8 lados com a borda e os quadrifólios, a água, a coluna com a taça de cima
    transbordando nos quatro fios d'água. O anjo pequeno do alto é uma cópia do anjo, no jogo. 14/dez: peças de torno
    (o perfil girado, sem tampas nem faces escondidas); os quadrifólios pintados nos lados (1204 -> uns 200 triângulos)."""
    m = Modelo('chafariz', semente=111)
    m.cortar = False
    r, n = CHAFARIZ_R, 8
    meio = math.pi / n  # as faces de frente para os eixos, como a bacia de antes
    parede = m.torno('blocos', [(r, 0), (r, 0.6)], lados=n, fase=meio)
    for k in range(1, n, 2):  # os quadrifólios, um lado sim e outro não
        a = k / n * math.tau
        m.estampar(parede, 'chafariz-lado', (-math.sin(a), math.cos(a), 0), (math.cos(a), math.sin(a), 0))
    m.torno('pedra', [(r + 0.06, 0.6), (r + 0.06, 0.69), (r - 0.3, 0.69), (r - 0.3, 0.5)], lados=n, fase=meio, torto=0.005)  # a borda
    m.torno('agua', [(r - 0.3, 0.5), (0, 0.5)], lados=n, fase=meio)
    # a coluna, a taça (a água em cima) e o pé do anjo
    m.torno('pedra', [(0.36, 0.5), (0.24, 0.62), (0.2, 1.25), (0.62, 1.38), (0.8, 1.5), (0.7, 1.5)], lados=6, fase=math.pi / 6, torto=0.006)
    m.torno('agua', [(0.7, 1.5), (0, 1.5)], lados=6, fase=math.pi / 6)
    m.torno('pedra', [(0.26, 1.5), (0.22, 1.62), (0, 1.62)], lados=6, fase=math.pi / 6)
    for k in range(4):
        a = k / 4 * math.tau + math.pi / 8
        c, s = math.cos(a), math.sin(a)
        m.tubo('agua', [Vector((c * 0.8, s * 0.8, 1.5)), Vector((c * 0.86, s * 0.86, 1.36)), Vector((c * 0.9, s * 0.9, 0.5))],
               [0.018, 0.014, 0.03], lados=3, tampa=False)
    return m


def estatua_encapuzada():
    """A figura encapuzada sentada no pedestal (a que chora com a mão no rosto, as referências do jardim)."""
    """14/dez: 418 -> uns 170 triângulos; a figura na pedra da estátua, o capuz em ponta."""
    m = Modelo('estatua-encapuzada', semente=113)
    m.cortar = False
    _pedra(m, 'pedra-musgo', (0, 0, 0.12), (1.2, 1.0, 0.24), torto=0.01)
    _pedra(m, 'blocos', (0, 0, 0.6), (1.0, 0.8, 0.72), torto=0.006)
    _pedra(m, 'pedra', (0, 0, 1.0), (1.1, 0.9, 0.1), torto=0.005, chao=False)
    m.tirar(m.caixa('pedra', (0, -0.41, 0.6), (0.06, 0.02, 0.36), chanfro=0), (0, 1, 0))  # a cruz na frente
    m.tirar(m.caixa('pedra', (0, -0.41, 0.66), (0.24, 0.02, 0.06), chanfro=0), (0, 1, 0))
    # o corpo: o manto sentado (largo embaixo, as costas curvadas), os joelhos e o manto caindo na frente
    m.torno('estatua', [(0.4, 1.05), (0.32, 1.4), (0.24, 1.72), (0.15, 1.9)], lados=6, fase=math.pi / 6, torto=0.02,
            centro=(0, 0.06, 0))
    _pedra(m, 'estatua', (0, -0.22, 1.2), (0.62, 0.45, 0.28), torto=0.015)
    m.tirar(m.caixa('estatua', (0, -0.47, 1.12), (0.56, 0.06, 0.38), chanfro=0, torto=0.01), (0, 1, 0))
    # o capuz: uma ponta de 4 lados caída para a frente (o rosto fica escondido)
    m.tubo('estatua', [Vector((0, -0.04, 1.82)), Vector((0, -0.12, 2.02)), Vector((0, -0.02, 2.2))], [0.18, 0.17, 0.02],
           lados=4, fase=PONTA, tampa=False, torto=0.008)
    m.tubo('estatua', [Vector((0.16, -0.1, 1.68)), Vector((0.14, -0.34, 1.5)), Vector((0.05, -0.3, 1.92))], [0.07, 0.06, 0.05],
           lados=4, fase=PONTA, tampa=False)  # o braço na cabeça
    m.tubo('estatua', [Vector((-0.16, -0.1, 1.68)), Vector((-0.12, -0.36, 1.36))], [0.07, 0.05], lados=4, fase=PONTA, tampa=False)
    return m


def _pinta_santa_pedestal():
    """A frente do pedestal da santa: os blocos e o quadrifólio entalhado no meio."""
    img = texturas.blocos(random.Random(201))
    T = texturas._tons((0.35, 0.33, 0.40), 6, 0.62, 1.28)
    q = _flor(0.14, 0.05, 4, 16)
    _entalhe(img, 'santa-pedestal', [[(x, 0.66 + z) for x, z in q + q[:1]]], T)
    return img


estampa('santa-pedestal', cel=(6, 3), tam=(1, 1), u=(-0.36, 0.36), v=(0.24, 1.08), pintar=_pinta_santa_pedestal)


def estatua_santa():
    """A santa no pedestal: o manto em pé com as pregas, as mãos postas, a cabeça coberta e a auréola."""
    """14/dez: 538 -> uns 150 triângulos; a figura na pedra da estátua, o quadrifólio do pedestal pintado (era um tubo)."""
    m = Modelo('estatua-santa', semente=115)
    m.cortar = False
    _pedra(m, 'pedra-musgo', (0, 0, 0.12), (0.95, 0.95, 0.24), torto=0.01)
    corpo = _pedra(m, 'blocos', (0, 0, 0.66), (0.72, 0.72, 0.84), torto=0.006)
    m.estampar(corpo, 'santa-pedestal', (1, 0, 0), (0, -1, 0))
    _pedra(m, 'pedra', (0, 0, 1.12), (0.84, 0.84, 0.1), torto=0.005, chao=False)
    m.torno('estatua', [(0.3, 1.17), (0.24, 1.6), (0.19, 2.1), (0.15, 2.42), (0.06, 2.47)], lados=6, fase=math.pi / 6, torto=0.015)
    m.caixa('estatua', (0, -0.02, 2.56), (0.17, 0.19, 0.22), chanfro=0, torto=0.006)  # a cabeça
    m.caixa('estatua', (0, 0.05, 2.53), (0.25, 0.17, 0.36), giro=(8, 0, 0), chanfro=0, torto=0.008)  # o véu, atrás da cabeça
    for s in (-1, 1):
        m.tubo('estatua', [Vector((s * 0.15, 0, 2.3)), Vector((s * 0.12, -0.12, 2.05)), Vector((s * 0.03, -0.2, 2.18))],
               [0.06, 0.05, 0.04], lados=4, fase=PONTA, tampa=False)
    m.caixa('estatua', (0, -0.21, 2.24), (0.07, 0.05, 0.15), chanfro=0)  # as mãos postas
    halo = m.arco(9, 0, 2.6, 0.22, 0.22, 0, math.tau)
    m.tubo('estatua', [Vector((x, 0.1, z)) for x, z in halo], [0.02] * len(halo), lados=3, fase=math.pi / 2, tampa=False)
    return m


def banco_jardim():
    """O banco de jardim (1,5 m): o ferro dos pés e dos braços em curva e as ripas de madeira. 14/dez: as ripas retas, o
    ferro de 3 lados; o trevo dos pés e os arabescos do encosto saíram (mal se viam: 768 -> uns 150 triângulos)."""
    m = Modelo('banco-jardim', semente=117)
    m.cortar = False
    for y, z in ((-0.15, 0.45), (0.0, 0.46), (0.15, 0.45)):
        m.caixa('madeira', (0, y, z), (1.5, 0.12, 0.035), chanfro=0)
    for z in (0.68, 0.84):
        m.caixa('madeira', (0, 0.27, z), (1.5, 0.035, 0.11), giro=(-12, 0, 0), chanfro=0)
    for s in (-1, 1):
        x = s * 0.7
        m.tubo('ferro', [Vector((x, -0.25, 0)), Vector((x, -0.21, 0.35)), Vector((x, -0.3, 0.6)), Vector((x, -0.18, 0.66))],
               [0.022] * 4, lados=3, tampa=False)  # o pé da frente e o braço
        m.tubo('ferro', [Vector((x, 0.28, 0)), Vector((x, 0.21, 0.3)), Vector((x, 0.33, 0.95))], [0.022] * 3, lados=3, tampa=False)
        m.tubo('ferro', [Vector((x, -0.25, 0.62)), Vector((x, 0.26, 0.6))], [0.018] * 2, lados=3, tampa=False)
    return m


def bebedouro():
    """O bebedouro de pássaros: o pé de pedra em balaústre e a bacia rasa com a água."""
    m = Modelo('bebedouro', semente=119)
    m.caixa('pedra-musgo', (0, 0, 0.06), (0.5, 0.5, 0.12), facetas=1, torto=0.008)
    m.tubo('pedra', [Vector((0, 0, 0.12)), Vector((0, 0, 0.3)), Vector((0, 0, 0.55)), Vector((0, 0, 0.75))], [0.18, 0.11, 0.14, 0.1], lados=8, torto=0.006)
    m.tubo('pedra', [Vector((0, 0, 0.75)), Vector((0, 0, 0.85)), Vector((0, 0, 0.95))], [0.12, 0.4, 0.45], lados=10, torto=0.006)
    m.tubo('agua', [Vector((0, 0, 0.93)), Vector((0, 0, 0.955))], [0.38, 0.38], lados=10)
    return m


def arco_rosas():
    """O arco de ferro com as rosas (1,6 m de vão, 2,8 m): as bases de pedra, as colunas de treliça, o arco com as pontas
    de lança, a hera subindo e as rosas."""
    m = Modelo('arco-rosas', semente=121)
    m.cortar = False
    for s in (-1, 1):
        x = s * 0.95
        m.tirar(m.caixa('pedra-musgo', (x, 0, 0.25), (0.46, 0.46, 0.5), chanfro=0, torto=0.008), (0, 0, -1), (0, 0, 1))
        for dx in (-0.15, 0.15):
            for dy in (-0.15, 0.15):
                m.tubo('ferro', [Vector((x + dx, dy, 0.5)), Vector((x + dx, dy, 2.2))], [0.018, 0.018], lados=3, tampa=False)
        for z in (0.9, 1.6):  # os anéis; a treliça em x dos lados saiu (14/dez)
            m.caixa('ferro', (x, 0, z), (0.34, 0.34, 0.03), chanfro=0)
        # o capitel de pedra no alto da coluna (12/dez, a pedido: o arco sai de dentro dele) e a ponta de ferro em cima
        m.tirar(m.caixa('pedra-musgo', (x, 0, 2.28), (0.5, 0.5, 0.16), chanfro=0, torto=0.006), (0, 0, 1))
        m.tirar(m.caixa('pedra', (x, 0, 2.39), (0.38, 0.38, 0.06), chanfro=0, torto=0.004), (0, 0, -1))
        m.tubo('ferro', [Vector((x, 0, 2.42)), Vector((x, 0, 2.85))], [0.03, 0.005], lados=4, tampa=False)
    for dy in (-0.15, 0.15):
        arco = m.arco(7, 0, 2.3, 0.95, 0.45, 0, math.pi)
        m.tubo('ferro', [Vector((x, dy, z)) for x, z in arco], [0.02] * len(arco), lados=3, tampa=False)
    # as rosas; a hera (eram bolas de folhas) virou raminhos planos que balançam, no jogo (galhos.ts, HERA)
    for k in range(6):
        s = -1 if k < 3 else 1
        z = 0.8 + (k % 3) * 0.55
        p = (s * (0.95 + m.sorte.uniform(-0.2, 0.2)), m.sorte.choice((-0.2, 0.2)), z)
        if k % 2:
            m.esfera('tecido', (p[0], p[1] * 1.2, p[2] + 0.08), 0.06, torto=0.008)
    m.esfera('tecido', (0.3, -0.2, 2.72), 0.06)
    return m


def poste_jardim():
    """O poste de ferro do jardim (3 m): a base, a coluna com os anéis, a lanterna acesa e a ponta; a hera no pé."""
    m = Modelo('poste-jardim', semente=123)
    m.cortar = False
    # 14/dez: o corpo inteiro numa peça de torno de 6 lados (a base, a coluna com um anel, o prato da lanterna), sem
    # tampas; as hastes da lanterna, de 3 lados; a hera (eram 2 bolas) virou raminhos planos no jogo (galhos.ts, HERA)
    m.torno('ferro', [(0.2, 0), (0.14, 0.3), (0.06, 0.36), (0.05, 1.3), (0.08, 1.3), (0.08, 1.36), (0.05, 1.36), (0.045, 2.48),
                      (0.18, 2.48), (0.12, 2.56)], lados=6)
    m.torno('luz', [(0.12, 2.56), (0.15, 2.9)], lados=6)
    for k in range(3):
        a = k / 3 * math.tau
        m.tubo('ferro', [Vector((math.cos(a) * 0.125, math.sin(a) * 0.125, 2.56)), Vector((math.cos(a) * 0.16, math.sin(a) * 0.16, 2.9))], [0.012, 0.012], lados=3, tampa=False)
    m.torno('ferro', [(0.2, 2.9), (0.08, 3.05), (0, 3.3)], lados=6)
    return m


def meio_fio():
    """O meio-fio dos caminhos (1 m): a pedra lascada, quase enterrada."""
    m = Modelo('meio-fio', semente=125)
    m.caixa('pedra', (0, 0, 0.06), (0.98, 0.2, 0.16), facetas=1, torto=0.01)
    return m


def _g(x, y, z):
    """Um ponto do jogo (x para a esquerda do corvo, y para cima, z para a frente) no Blender."""
    return (x, -z, y)


def _deitada(m, fam, pts, y, esp):
    """Uma placa deitada (as asas, a cauda): pts em x z do jogo, na altura y, com a espessura esp."""
    m.perfil(fam, pts, y - esp / 2, y + esp / 2, giro=(90, 0, 0))


def _em_pe(m, fam, pts, x, esp):
    """Uma placa em pé, de lado (as penas do papo): pts em z y do jogo, no x, com a espessura esp."""
    m.perfil(fam, [(-z, y) for z, y in pts], -x - esp / 2, -x + esp / 2, giro=(0, 0, 90))


def _pena(m, x, z, dx, dz, comp, larg, y, esp=0.007):
    """Uma pena comprida deitada (das asas, da cauda): da base (x, z) na direção (dx, dz), no plano x z do jogo."""
    n = math.hypot(dx, dz)
    dx, dz = dx / n, dz / n
    nx, nz = -dz, dx
    pts = [(x + nx * larg * 0.3, z + nz * larg * 0.3), (x + dx * comp * 0.5 + nx * larg * 0.5, z + dz * comp * 0.5 + nz * larg * 0.5),
           (x + dx * comp, z + dz * comp),
           (x + dx * comp * 0.5 - nx * larg * 0.5, z + dz * comp * 0.5 - nz * larg * 0.5), (x - nx * larg * 0.3, z - nz * larg * 0.3)]
    _deitada(m, 'penas', pts, y, esp)


# onde gira cada parte (m, no jogo): o jogo liga nas pastas da Gralha (corpo › pescoco › cabeca › bico_baixo; asa_e ›
# asa_ponta_e; cauda; perna_e) e anima com as contas dela
PIVOS_CORVO = {
    'corpo': (0, 0, 0), 'pescoco': (0, 0.02, 0.08), 'cabeca': (0, 0.045, 0.125), 'bico_baixo': (0, 0.036, 0.19),
    'asa_e': (0.05, 0.035, 0.03), 'asa_ponta_e': (0.245, 0.035, 0.03), 'asa_d': (-0.05, 0.035, 0.03), 'asa_ponta_d': (-0.245, 0.035, 0.03),
    'cauda': (0, 0.0, -0.12), 'perna_e': (0.025, -0.045, 0.0), 'perna_d': (-0.025, -0.045, 0.0),
}


def corvo():
    """O corvo do cenário (12/dez): um corvo de verdade, não a Gralha (o bico normal, as penas pretas assentadas, o bico e as pernas pretos também, os olhos
    amarelos acesos). Uns 0,55 m do bico à cauda e 1 m de asa a asa. Feito de asas abertas (a pose do voo: o jogo fecha
    as asas e desce as pernas para pousar). Cada parte é um objeto, com a origem no ponto onde gira."""
    partes = []

    def parte(nome, semente):
        m = Modelo('corvo-' + nome, semente=semente)
        partes.append(m)
        return m

    m = parte('corpo', 61)  # o corpo, em gota: o peito cheio e afinando para a cauda
    m.tubo('penas', [_g(0, -0.004, -0.14), _g(0, 0.0, -0.08), _g(0, 0.008, -0.01), _g(0, 0.012, 0.05), _g(0, 0.022, 0.095)],
           [0.026, 0.05, 0.062, 0.056, 0.04], lados=6, torto=0.004)
    for x in (-0.03, 0.03):  # as penas do flanco, por cima das coxas
        _em_pe(m, 'penas', [(0.03, -0.01), (-0.07, -0.025), (-0.11, -0.04), (0.0, -0.05)], x * 1.6, 0.006)

    m = parte('pescoco', 62)  # o pescoço curto, com o papo de penas compridas (a "barba" do corvo)
    m.tubo('penas', [_g(0, 0.012, 0.06), _g(0, 0.03, 0.1), _g(0, 0.042, 0.128)], [0.048, 0.04, 0.032], lados=6, torto=0.003)
    for x, z in ((-0.012, 0.11), (0.0, 0.118), (0.012, 0.11)):
        _em_pe(m, 'penas', [(z, 0.02), (z + 0.012, -0.002), (z - 0.028, -0.03), (z - 0.012, 0.0)], x, 0.006)

    m = parte('cabeca', 63)  # a cabeça, o bico de cima (o normal, de corvo) e os olhos
    m.tubo('penas', [_g(0, 0.045, 0.105), _g(0, 0.052, 0.135), _g(0, 0.054, 0.163), _g(0, 0.048, 0.19)], [0.03, 0.04, 0.037, 0.022], lados=6, torto=0.003)
    m.tubo('penas', [_g(0, 0.048, 0.185), _g(0, 0.046, 0.225), _g(0, 0.038, 0.258), _g(0, 0.029, 0.27)], [0.017, 0.011, 0.005, 0.001], lados=4, fase=math.pi / 4)
    for s in (-1, 1):
        m.caixa('luz', _g(s * 0.032, 0.06, 0.165), (0.008, 0.014, 0.012), chanfro=0)

    m = parte('bico_baixo', 64)
    m.tubo('penas', [_g(0, 0.036, 0.186), _g(0, 0.034, 0.225), _g(0, 0.031, 0.255)], [0.012, 0.008, 0.001], lados=3)

    for s, l in ((1, 'e'), (-1, 'd')):
        m = parte('asa_' + l, 65 if s > 0 else 66)  # o braço: a beirada da frente, as cobertas e as penas de trás em dentes
        m.tubo('penas', [_g(s * 0.04, 0.037, 0.048), _g(s * 0.25, 0.037, 0.042)], [0.012, 0.009], lados=4)
        pts = [(0.04, 0.055), (0.12, 0.06), (0.25, 0.045), (0.25, -0.075), (0.23, -0.11), (0.21, -0.085), (0.19, -0.125),
               (0.17, -0.09), (0.15, -0.13), (0.13, -0.09), (0.11, -0.125), (0.09, -0.085), (0.07, -0.11), (0.04, -0.06)]
        _deitada(m, 'penas', [(s * x, z) for x, z in pts], 0.035, 0.01)
        pts = [(0.05, 0.058), (0.25, 0.047), (0.25, -0.02), (0.22, -0.042), (0.18, -0.02), (0.14, -0.046), (0.1, -0.02), (0.06, -0.04)]
        _deitada(m, 'penas', [(s * x, z) for x, z in pts], 0.043, 0.007)

        m = parte('asa_ponta_' + l, 67 if s > 0 else 68)  # a mão e as seis penas da ponta, abertas em leque (os "dedos")
        m.tubo('penas', [_g(s * 0.245, 0.037, 0.045), _g(s * 0.35, 0.035, 0.028)], [0.009, 0.006], lados=4)
        pts = [(0.245, 0.047), (0.33, 0.04), (0.36, 0.02), (0.34, -0.04), (0.3, -0.07), (0.245, -0.08)]
        _deitada(m, 'penas', [(s * x, z) for x, z in pts], 0.035, 0.009)
        for i, (a, comp) in enumerate(zip((0.12, 0.0, -0.13, -0.27, -0.42, -0.58), (0.15, 0.17, 0.17, 0.16, 0.14, 0.12))):
            _pena(m, s * (0.345 - 0.009 * i), 0.025 - 0.017 * i, s * math.cos(a), math.sin(a), comp, 0.032, 0.034 + 0.002 * (i % 2))

    m = parte('cauda', 69)  # a cauda em leque, a do meio mais comprida; as cobertas por cima
    for i, b in enumerate((-0.3, -0.2, -0.1, 0.0, 0.1, 0.2, 0.3)):
        _pena(m, b * 0.08, -0.105, math.sin(b), -math.cos(b), 0.19 - abs(b) * 0.1, 0.036, -0.004 + 0.0015 * (i % 2))
    _deitada(m, 'penas', [(-0.03, -0.09), (0.03, -0.09), (0.042, -0.16), (0.0, -0.18), (-0.042, -0.16)], 0.004, 0.006)

    for s, l in ((1, 'e'), (-1, 'd')):
        m = parte('perna_' + l, 70 if s > 0 else 71)  # a coxa de penas, a perna fina e os dedos (feitos para o pouso)
        x = s * 0.025
        m.tubo('penas', [_g(x, -0.035, 0.01), _g(x, -0.05, -0.02)], [0.018, 0.012], lados=5)
        m.tubo('penas', [_g(x, -0.05, -0.02), _g(x, -0.055, -0.075)], [0.0055, 0.0045], lados=3)
        pe = Vector(_g(x, -0.056, -0.075))
        # pousado, a perna gira 1,6 rad com o corpo erguido: o dedo que aqui aponta para baixo fica para a frente
        for dx in (-0.35, 0.0, 0.35):
            d = Vector(_g(math.sin(dx) * 0.4, -0.997, -0.13)).normalized()
            m.tubo('penas', [pe, pe + d * 0.045], [0.0045, 0.0015], lados=3)
        m.tubo('penas', [pe, pe + Vector(_g(0, 1.0, -0.4)).normalized() * 0.03], [0.004, 0.0015], lados=3)
    return partes


def s_ok(x, sx):
    return x * sx > 0.001


def fotografar(obs, pasta):
    """As fotos de conferência: cada objeto de três lados e o grupo, com a textura do atlas como sai."""
    cena = bpy.context.scene
    cena.render.engine = 'BLENDER_WORKBENCH'
    cena.display.shading.light = 'STUDIO'
    cena.display.shading.color_type = 'TEXTURE'
    cena.display.shading.show_cavity = False
    cena.render.resolution_x, cena.render.resolution_y = 1200, 700
    cena.render.film_transparent = False
    mundo = cena.world or bpy.data.worlds.new('mundo')
    cena.world = mundo
    cena.display.shading.background_type = 'VIEWPORT'
    cena.display.shading.background_color = (0.05, 0.05, 0.08)
    cam_dados = bpy.data.cameras.new('cam')
    cam_dados.lens = 50
    cam = bpy.data.objects.new('cam', cam_dados)
    cena.collection.objects.link(cam)
    cena.camera = cam

    def foto(alvo, dist, alto, angulo, nome):
        alvo = Vector(alvo)
        cam.location = alvo + Vector((math.sin(angulo) * dist, -math.cos(angulo) * dist, alto))
        cam.rotation_euler = (alvo - cam.location).to_track_quat('-Z', 'Y').to_euler()
        cena.render.filepath = os.path.join(pasta, nome)
        bpy.ops.render.render(write_still=True)

    # o grupo: lado a lado, cada um na largura dele
    x = 0.0
    for ob in obs:
        xs = [v.co.x for v in ob.data.vertices]
        ob.location.x = x - min(xs)
        x += max(xs) - min(xs) + 0.35
    alto = max(v.co.z for ob in obs for v in ob.data.vertices)
    foto((x / 2, 0, alto * 0.45), max(x, alto) * 1.25 + 1, alto * 0.35, 0.25, 'grupo.png')
    for ob in obs:
        for o in obs:
            o.hide_render = o is not ob  # só ele na foto
        alto = max(v.co.z for v in ob.data.vertices)
        meio = ob.location.x + sum(v.co.x for v in ob.data.vertices) / len(ob.data.vertices)
        for i, ang in enumerate((0.5, 2.4, -1.6)):
            foto((meio, 0, alto * 0.5), alto * 2.4 + 0.8, alto * 0.3, ang, f'{ob.name}-{i}.png')
        ob.location.x = 0


TODOS = (lapide_reta, lapide_arredondada, lapide_quebrada, lapide_bruta, lapide_corvo, lapide_cordeiro,
         cruz, cruz_celtica, cruz_caida, cruz_madeira, pilar, pilar_lampiao, grade, portao, mausoleu, mausoleu_pequeno, anjo, capela, igreja, vitral, vitral_quebrado,
         banco_igreja, tumulo, tumulo_tampa, crucifixo, estandarte, arandela, tapete, velas_chao, entulho_pedra,
         arbusto, arbusto_pequeno, arbusto_flores, roseira, canteiro, cerca_viva, cerca_viva_arco, cerca_viva_canto,
         cerca_viva_quebrada, cerca_viva_pilar, chafariz, estatua_encapuzada, estatua_santa, banco_jardim, bebedouro, arco_rosas,
         poste_jardim, meio_fio,
         arvore_seca, arvore_grande, toco, pinheiro, cova_aberta, monte_terra, caixao, pa, picareta)


def principal():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    os.makedirs(SAIDA, exist_ok=True)
    mat = atlas(os.path.join(SAIDA, 'atlas.png'))
    obs = [f().objeto(mat) for f in TODOS]
    for ob in obs:
        caminho = os.path.join(SAIDA, ob.name + '.glb')
        exportar(ob, caminho)
        print(f'{ob.name}: {triangulos(ob)} triângulos, {os.path.getsize(caminho) / 1024:.1f} KB')
    obs.append(gravar_corvo(mat))
    # as fotos: todas, ou só as dos nomes dados depois da pasta (os outros não saem na foto)
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    if args:
        os.makedirs(args[0], exist_ok=True)
        so = [ob for ob in obs if not args[1:] or ob.name in args[1:]]
        for ob in bpy.context.scene.objects:
            ob.hide_render = ob not in so
        fotografar(so, args[0])


def gravar_corvo(mat):
    """O corvo: as partes num .glb só, cada uma com a origem no ponto onde gira (o jogo lê o pivô do nó). Devolve uma
    cópia de todas juntas, para a foto."""
    partes = [m.objeto(mat) for m in corvo()]
    for ob in partes:
        p = Vector(_g(*PIVOS_CORVO[ob.name[len('corvo-'):]]))
        ob.data.transform(Matrix.Translation(-p))
        ob.location = p
    caminho = os.path.join(SAIDA, 'corvo.glb')
    exportar(partes, caminho)
    print(f'corvo: {sum(triangulos(ob) for ob in partes)} triângulos em {len(partes)} partes, {os.path.getsize(caminho) / 1024:.1f} KB')
    bm = bmesh.new()
    for ob in partes:
        copia = ob.data.copy()
        copia.transform(ob.matrix_world)
        bm.from_mesh(copia)
        bpy.data.meshes.remove(copia)
        ob.hide_render = True
    malha = bpy.data.meshes.new('corvo')
    bm.to_mesh(malha)
    bm.free()
    malha.materials.append(mat[0])
    malha.materials.append(mat[1])
    junto = bpy.data.objects.new('corvo', malha)
    bpy.context.scene.collection.objects.link(junto)
    return junto


principal()
