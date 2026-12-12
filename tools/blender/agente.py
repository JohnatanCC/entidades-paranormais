# O Matheus refinado (13/dez, em teste): o modelo do jogo (modelos/agente.bbmodel) levado para o Blender como ele é, bloco
# por bloco e com a textura dele, e refinado por cima sem trocar o esqueleto nem as proporções. O corpo: os mesmos blocos,
# afinados (os braços e as pernas para a ponta, a cintura, o ombro). A cabeça e o
# cabelo: a cabeça facetada no lugar dos blocos (mais comprida, com o rosto em relevo: a testa, as órbitas, as maçãs, o
# nariz, os lábios, o queixo) e o cabelo em mechas grossas no lugar das caixas. As peças que as expressões mexem (os olhos, as íris, as sobrancelhas, a boca) e as juntas das mechas
# que balançam ficam onde estavam. As fotos mostram o atual (à esquerda) e o refinado (à direita).
# Roda no Blender: blender -b --factory-startup -P tools/blender/agente.py -- <pasta das fotos>
import base64
import json
import math
import os
import random
import sys
import tempfile

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
MODELO = os.path.join(AQUI, '..', '..', 'modelos', 'agente.bbmodel')
U = 1 / 32  # 32 unidades do Blockbench = 1 m

# os blocos da cabeça que a cabeça facetada substitui (o cabelo sai inteiro: tudo o que está na pasta cabelo)
BLOCOS_DA_CABECA = {'cranio', 'maxilar', 'queixo', 'nariz', 'nariz_base', 'face_e', 'face_d', 'bochecha_e', 'bochecha_d'}


# o corpo refinado: os blocos são os mesmos (com a textura deles), só mudam de largura ao longo da altura. Para cada junta:
# o eixo dela (x, z) e a largura em cada altura (y, quanto). Os braços e as pernas afinam para a ponta, o ombro arredonda
# em cima, a cintura estreita (o tronco em V), a bota fica mais larga que a canela (a calça por dentro dela).
AFINA = {
    'tronco': (0, 0, ((46.4, 1.05), (39.9, 0.98), (33, 0.8))),
    'quadril': (0, 0, ((33, 0.82), (27, 0.88))),
    'braco': (6.64, 0, ((47, 0.75), (45.4, 1.0), (44.2, 0.96), (35, 0.72))),
    'antebraco': (6.64, 0, ((35.2, 0.78), (28, 0.64), (26.25, 0.74))),
    'coxa': (3, 0, ((28, 0.92), (21, 0.84), (15, 0.7))),
    'canela': (3, 0, ((16.9, 0.72), (15, 0.74), (9.5, 0.6), (9.49, 0.92), (3.5, 0.92))),
}


def afinar(pasta, p):
    """O ponto de um bloco no corpo refinado: mais perto do eixo da junta dele, conforme a altura."""
    lado = -1 if pasta.endswith('_d') else 1
    regra = AFINA.get(pasta[:-2] if pasta.endswith(('_e', '_d')) else pasta)
    if not regra:
        return p
    ex, ez, curva = regra
    k = curva[0][1] if p.y >= curva[0][0] else curva[-1][1]
    for (y0, k0), (y1, k1) in zip(curva, curva[1:]):
        if y1 <= p.y <= y0:
            k = k0 + (k1 - k0) * (y0 - p.y) / max(y0 - y1, 1e-6)
            break
    if ex == 0:  # o tronco e o quadril só estreitam de lado (a mochila fica onde está)
        return Vector((p.x * k, p.y, p.z))
    return Vector((lado * ex + (p.x - lado * ex) * k, p.y, ez + (p.z - ez) * k))


def para_blender(p):
    """Do jogo (y para cima, z para a frente) para o Blender (z para cima, a frente em -y), em metros."""
    return Vector((p[0], -p[2], p[1])) * U


def giro(rot, origem):
    """A rotação de um bloco ou de uma pasta em volta da origem dela (a ordem ZYX do Blockbench)."""
    if not rot or not any(rot):
        return Matrix.Identity(4)
    r = Euler([math.radians(a) for a in rot], 'XYZ').to_matrix().to_4x4()
    o = Vector(origem)
    return Matrix.Translation(o) @ r @ Matrix.Translation(-o)


class Modelo:
    def __init__(self):
        with open(MODELO, encoding='utf-8') as f:
            self.m = json.load(f)
        self.blocos = {e['uuid']: e for e in self.m['elements']}
        self.larg, self.alt = self.m['resolution']['width'], self.m['resolution']['height']
        # a textura vem dentro do arquivo
        dados = self.m['textures'][0]['source'].split(',', 1)[1]
        caminho = os.path.join(tempfile.gettempdir(), 'agente-textura.png')
        with open(caminho, 'wb') as f:
            f.write(base64.b64decode(dados))
        self.imagem = bpy.data.images.load(caminho)
        self.imagem.pack()
        self.pixels = list(self.imagem.pixels)
        self.mats = {}

    def cor_da_face(self, bloco, face):
        """A cor média de uma face de um bloco na textura (para as peças novas terem as cores do modelo)."""
        e = next(b for b in self.m['elements'] if b['name'] == bloco)
        u0, v0, u1, v1 = e['faces'][face]['uv']
        w, h = self.imagem.size
        xs = range(int(min(u0, u1) / self.larg * w), max(int(max(u0, u1) / self.larg * w), int(min(u0, u1) / self.larg * w) + 1))
        ys = range(int(min(v0, v1) / self.alt * h), max(int(max(v0, v1) / self.alt * h), int(min(v0, v1) / self.alt * h) + 1))
        soma, n = [0.0, 0.0, 0.0], 0
        for y in ys:
            for x in xs:
                i = ((h - 1 - y) * w + x) * 4
                if self.pixels[i + 3] > 0.5:
                    soma = [s + self.pixels[i + k] for k, s in enumerate(soma)]
                    n += 1
        linear = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4  # a textura está em sRGB
        return [linear(s / max(n, 1)) for s in soma] + [1.0]

    def material(self, nome, cor=None):
        if nome in self.mats:
            return self.mats[nome]
        mt = bpy.data.materials.new(nome)
        if cor is None:  # o da textura do modelo, em pixel
            mt.use_nodes = True
            nos = mt.node_tree.nodes
            tex = nos.new('ShaderNodeTexImage')
            tex.image, tex.interpolation = self.imagem, 'Closest'
            mt.node_tree.links.new(tex.outputs['Color'], nos['Principled BSDF'].inputs['Base Color'])
            nos.active = tex
        else:
            mt.diffuse_color = cor
        self.mats[nome] = mt
        return mt

    def montar(self, nome, refinado):
        """O modelo num objeto só: os blocos com a textura; no refinado, a cabeça e o cabelo novos no lugar dos blocos."""
        bm = bmesh.new()
        uv = bm.loops.layers.uv.new('uv')
        junta = bm.verts.layers.string.new('junta')
        fam = bm.faces.layers.string.new('familia')

        def bloco(e, m, pasta):
            inf = e.get('inflate', 0) or 0
            a = [c - inf for c in e['from']]
            b = [c + inf for c in e['to']]
            m = m @ giro(e.get('rotation'), e.get('origin', [0, 0, 0]))
            canto = lambda x, y, z: m @ Vector(((b if x else a)[0], (b if y else a)[1], (b if z else a)[2]))
            p = lambda x, y, z: bm.verts.new(para_blender(afinar(pasta, canto(x, y, z)) if refinado else canto(x, y, z)))
            # os quatro cantos de cada face, na ordem da textura: em cima à esquerda, em cima à direita, embaixo à direita, embaixo à esquerda
            cantos = {
                'south': ((0, 1, 1), (1, 1, 1), (1, 0, 1), (0, 0, 1)), 'north': ((1, 1, 0), (0, 1, 0), (0, 0, 0), (1, 0, 0)),
                'east': ((1, 1, 1), (1, 1, 0), (1, 0, 0), (1, 0, 1)), 'west': ((0, 1, 0), (0, 1, 1), (0, 0, 1), (0, 0, 0)),
                'up': ((0, 1, 0), (1, 1, 0), (1, 1, 1), (0, 1, 1)), 'down': ((0, 0, 1), (1, 0, 1), (1, 0, 0), (0, 0, 0)),
            }
            for lado, cs in cantos.items():
                f = e['faces'].get(lado)
                if not f or f.get('texture') is None:
                    continue
                vs = [p(*c) for c in cs]
                for v in vs:
                    v[junta] = pasta.encode()
                face = bm.faces.new(list(reversed(vs)))
                face[fam] = b'textura'
                u0, v0, u1, v1 = f['uv']
                for laco, (u, v) in zip(face.loops, reversed(((u0, v0), (u1, v0), (u1, v1), (u0, v1)))):
                    laco[uv].uv = (u / self.larg, 1 - v / self.alt)

        def andar(no, m, pasta, no_cabelo):
            if isinstance(no, str):
                e = self.blocos[no]
                if e.get('visibility') is False:
                    return
                if refinado and (no_cabelo or e['name'] in BLOCOS_DA_CABECA):
                    return
                if pasta == 'boca':
                    return  # no jogo a boca fica fechada: a peça encolhe até sumir e aparece a boca pintada no rosto
                bloco(e, m, pasta)
                return
            m = m @ giro(no.get('rotation'), no['origin'])
            for c in no.get('children', []):
                andar(c, m, no['name'], no_cabelo or no['name'] == 'cabelo')

        for raiz in self.m['outliner']:
            andar(raiz, Matrix.Identity(4), 'raiz', False)
        antes = len(bm.faces)
        if refinado:
            Refino(self, bm, junta, fam, uv).tudo()
        me = bpy.data.meshes.new(nome)
        fams = [f[fam].decode() for f in bm.faces]
        juntas = [v[junta].decode() for v in bm.verts]
        bm.faces.ensure_lookup_table()
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[antes:])
        bm.to_mesh(me)
        bm.free()
        ob = bpy.data.objects.new(nome, me)
        bpy.context.scene.collection.objects.link(ob)
        nomes = []
        for p, f in zip(me.polygons, fams):
            if f not in nomes:
                nomes.append(f)
                me.materials.append(self.material(f, None if f == 'textura' else self.cores[f]))
            p.material_index = nomes.index(f)
        for v, j in zip(me.vertices, juntas):
            g = ob.vertex_groups.get(j) or ob.vertex_groups.new(name=j)
            g.add([v.index], 1.0, 'REPLACE')
        print(f'{nome}: {sum(len(p.vertices) - 2 for p in me.polygons)} triângulos, {len(ob.vertex_groups)} juntas')
        return ob

    @property
    def cores(self):
        if not hasattr(self, '_cores'):
            pele = self.cor_da_face('cranio', 'south')
            cabelo = self.cor_da_face('cabelo_topo', 'up')
            escuro = lambda c, k: [x * k for x in c[:3]] + [1.0]
            self._cores = {'pele': pele, 'pele-sombra': escuro(pele, 0.72), 'barba': escuro(pele, 0.8), 'cabelo': cabelo,
                           'cabelo-claro': escuro(cabelo, 1.45), 'cabelo-escuro': escuro(cabelo, 0.7)}
        return self._cores


# a cabeça, fatia por fatia, de baixo para cima: a altura, a meia largura, o canto cortado do lado, a parte de trás, e o
# quanto o rosto vem para a frente em 5 pontos, do meio até a borda (0, 20, 45, 75 e 100 % da largura do rosto).
# Os olhos, as sobrancelhas e a boca do jogo ficam no plano z = 3,15: o rosto em volta sai mais (a testa, as maçãs, o
# nariz, os lábios, o queixo), e eles ficam fundos, nas órbitas.
LINHAS = [
    (47.6, 0.80, 0.30, 1.0, (2.75, 2.75, 2.70, 2.60, 2.50)),    # embaixo do queixo (mais comprido que o dos blocos)
    (48.1, 1.35, 0.40, 0.0, (3.30, 3.26, 3.12, 2.85, 2.60)),    # o queixo, para a frente
    (48.54, 1.85, 0.50, -1.1, (3.12, 3.10, 3.04, 2.85, 2.55)),  # a covinha embaixo do lábio
    (49.2, 2.15, 0.60, -2.0, (3.40, 3.36, 3.20, 2.95, 2.60)),   # os lábios
    (49.53, 2.35, 0.70, -2.5, (3.42, 3.38, 3.22, 3.00, 2.65)),  # o canto do maxilar
    (50.1, 2.50, 0.75, -2.9, (3.42, 3.38, 3.26, 3.05, 2.70)),   # a base do nariz
    (50.9, 2.68, 0.80, -3.25, (3.40, 3.36, 3.32, 3.18, 2.78)),  # as maçãs
    (51.45, 2.74, 0.60, -3.4, (3.42, 3.24, 3.16, 3.12, 2.98)),  # embaixo do olho
    (51.83, 2.76, 0.60, -3.5, (3.46, 3.10, 3.06, 3.06, 2.98)),  # o olho, fundo
    (52.25, 2.80, 0.60, -3.55, (3.46, 3.14, 3.10, 3.08, 2.98)),
    (52.7, 2.82, 0.50, -3.6, (3.46, 3.20, 3.18, 3.14, 3.00)),   # a sobrancelha
    (53.1, 2.85, 0.60, -3.6, (3.44, 3.46, 3.46, 3.34, 2.95)),   # o osso da testa, por cima do olho
    (53.6, 2.85, 0.90, -3.6, (3.30, 3.30, 3.28, 3.15, 2.75)),   # a testa
    (54.5, 2.70, 1.10, -3.5, (3.10, 3.10, 3.05, 2.90, 2.50)),
    (55.2, 1.90, 0.90, -2.7, (2.20, 2.20, 2.15, 2.00, 1.70)),
]
PARTES = (0.0, 0.2, 0.45, 0.75, 1.0)


class Refino:
    """A cabeça e o cabelo novos, nas medidas do modelo (unidades do Blockbench: y para cima, z para a frente)."""

    def __init__(self, modelo, bm, junta, fam, uv):
        self.modelo, self.bm, self.junta, self.fam, self.uv = modelo, bm, junta, fam, uv
        self.sorte = random.Random(11)

    def v(self, p, junta):
        v = self.bm.verts.new(para_blender(p))
        v[self.junta] = junta.encode()
        return v

    def face(self, vs, fam):
        f = self.bm.faces.new(vs)
        f[self.fam] = fam.encode()

    def pintada(self, vs, pts):
        """Uma face do rosto com a pintura do bloco que ela substitui (a face sul dele, na textura), projetada de frente:
        cada canto pega o ponto da textura que ficava ali. A barba por fazer, a boca e as sombras continuam as do modelo."""
        meio = sum(p[1] for p in pts) / len(pts)
        bloco = 'queixo' if meio < 48.54 else ('maxilar' if meio < 49.53 else 'cranio')
        e = next(b for b in self.modelo.m['elements'] if b['name'] == bloco)
        u0, v0, u1, v1 = e['faces']['south']['uv']
        (x0, y0, _), (x1, y1, _) = e['from'], e['to']
        f = self.bm.faces.new(vs)
        f[self.fam] = b'textura'
        de = {v: p for v, p in zip(vs, pts)}
        for laco in f.loops:
            x, y, _ = de[laco.vert]
            if bloco == 'queixo':  # o queixo novo é mais comprido: a pintura do bloco estica até embaixo
                y = 48.0 + (y - 47.6) / (48.54 - 47.6) * 0.54
            x, y = min(max(x, x0), x1), min(max(y, y0), y1)
            u = u0 + (x - x0) / (x1 - x0) * (u1 - u0)
            v = v0 + (y1 - y) / (y1 - y0) * (v1 - v0)
            laco[self.uv].uv = (u / self.modelo.larg, 1 - v / self.modelo.alt)

    def tudo(self):
        self.cabeca()
        self.cabelo()

    def cabeca(self):
        aneis = []
        for y, w, c, zb, zs in LINHAS:
            rosto = w - c
            dir_ = [(PARTES[i] * rosto, zs[i]) for i in range(5)] + [(w, zs[4] - c), (w, zb + c), (rosto, zb)]
            aneis.append([(x, y, z) for x, z in dir_ + [(-x, z) for x, z in reversed(dir_[1:])]])
        n = len(aneis[0])
        vs = [[self.v(p, 'cabeca') for p in a] for a in aneis]
        for k in range(len(aneis) - 1):
            for i in range(n):
                j = (i + 1) % n
                quina = (vs[k][i], vs[k][j], vs[k + 1][j], vs[k + 1][i])
                pts = (aneis[k][i], aneis[k][j], aneis[k + 1][j], aneis[k + 1][i])
                if i < 4 or i >= 11:  # o rosto
                    self.pintada(quina, pts)
                else:
                    y, z = sum(p[1] for p in pts) / 4, sum(p[2] for p in pts) / 4
                    self.face(quina, 'barba' if (y < 50.3 and z > 0.3) else 'pele')
        self.face(vs[0], 'barba')
        self.face(list(reversed(vs[-1])), 'cabelo')
        # o nariz: sai do rosto entre os olhos e desce até a ponta; o lado de baixo, na sombra
        a, b = Vector((0, 52.45, 3.42)), Vector((0, 50.5, 4.1))
        pts = [a + Vector((-0.2, 0, 0)), a + Vector((0.2, 0, 0)), b + Vector((-0.22, 0.25, 0)), b + Vector((0.22, 0.25, 0)),
               Vector((-0.62, 50.2, 3.36)), Vector((0.62, 50.2, 3.36)), Vector((-0.4, 51.9, 3.3)), Vector((0.4, 51.9, 3.3)), b]
        p = [self.v(q, 'cabeca') for q in pts]
        self.face((p[0], p[1], p[3], p[2]), 'pele')        # o dorso
        self.face((p[2], p[3], p[8]), 'pele')              # a ponta
        self.face((p[1], p[7], p[5], p[3]), 'pele')        # os lados
        self.face((p[0], p[2], p[4], p[6]), 'pele')
        self.face((p[3], p[5], p[8]), 'pele-sombra')       # embaixo
        self.face((p[2], p[8], p[4]), 'pele-sombra')
        self.face((p[4], p[8], p[5]), 'pele-sombra')

    # ---- o cabelo: um casco e mechas grossas por cima, seguindo a cabeça

    CENTRO, RAIOS = Vector((0, 52.2, -0.2)), Vector((3.35, 3.9, 4.1))

    def na_cabeca(self, az, el, folga=0.0):
        """O ponto do cabelo numa direção (az: 0 = a frente, pi/2 = a esquerda dele, pi = atrás; el: a altura, pi/2 = o
        alto) e para onde é fora."""
        d = Vector((math.cos(el) * math.sin(az), math.sin(el), math.cos(el) * math.cos(az)))
        p = self.CENTRO + Vector((d.x * self.RAIOS.x, d.y * self.RAIOS.y, d.z * self.RAIOS.z)) * (1 + folga)
        return p, Vector((d.x / self.RAIOS.x, d.y / self.RAIOS.y, d.z / self.RAIOS.z)).normalized()

    def mecha(self, caminho, larg, junta, fam, esp=0.3):
        """Uma mecha grossa: uma folha de seção em losango (a quina no meio dela) que alarga depois da raiz, afina e
        termina numa ponta. caminho = [(ponto, para fora)], da raiz à ponta."""
        n = len(caminho) - 1
        aneis = []
        for i, (p, fora) in enumerate(caminho[:-1]):
            u = i / n
            k = 0.7 + u / 0.3 * 0.3 if u < 0.3 else (1.0 - (u - 0.3) / 0.7 * 0.55)
            tg = (caminho[i + 1][0] - caminho[max(0, i - 1)][0]).normalized()
            lado = tg.cross(fora).normalized()
            aneis.append([self.v(p + d, junta) for d in (-lado * larg * k / 2, fora * larg * esp * k, lado * larg * k / 2, -fora * larg * esp * k * 0.5)])
        bico = self.v(caminho[-1][0], junta)
        for k in range(len(aneis) - 1):
            for i in range(4):
                j = (i + 1) % 4
                self.face((aneis[k][i], aneis[k][j], aneis[k + 1][j], aneis[k + 1][i]), fam)
        for i in range(4):
            self.face((aneis[-1][i], aneis[-1][(i + 1) % 4], bico), fam)
        self.face(aneis[0], fam)

    def cabelo(self):
        s = self.sorte
        cor = lambda: s.choice(('cabelo', 'cabelo', 'cabelo-claro', 'cabelo-escuro'))

        def borda(az):
            """Até onde o cabelo desce em cada lado: a testa, por cima da orelha, a nuca."""
            a = abs(math.remainder(az, math.tau))
            if a < 0.6:
                return 0.5
            if a < 1.5:
                return 0.5 - (a - 0.6) / 0.9 * 0.5
            if a < 2.0:
                return 0.0 - (a - 1.5) / 0.5 * 0.6
            return -0.75

        # o casco, escuro, por baixo das mechas
        N, els = 12, (-0.85, -0.45, -0.05, 0.35, 0.75, 1.15)
        grade = {(k, i): self.v(self.na_cabeca(i / N * math.tau, el)[0], 'cabelo') for k, el in enumerate(els) for i in range(N)}
        topo = self.v(self.na_cabeca(0, math.pi / 2)[0], 'cabelo')
        for k in range(len(els) - 1):
            for i in range(N):
                j = (i + 1) % N
                if els[k + 1] > borda((i + 0.5) / N * math.tau):
                    self.face((grade[k, i], grade[k, j], grade[k + 1, j], grade[k + 1, i]), 'cabelo-escuro')
        for i in range(N):
            self.face((grade[len(els) - 1, i], grade[len(els) - 1, (i + 1) % N], topo), 'cabelo-escuro')

        def cair(az0, el0, az1, el1, larg, junta='cabelo', levanta=0.05, desce=0.0, passos=4):
            """Uma mecha que nasce numa direção e deita até a outra, um pouco levantada no meio; desce: continua solta
            para baixo (a nuca), abrindo na ponta."""
            cam = []
            for i in range(passos + 1):
                u = i / passos
                cam.append(self.na_cabeca(az0 + (az1 - az0) * u, el0 + (el1 - el0) * u, 0.03 + levanta * math.sin(u * math.pi * 0.8)))
            if desce:
                p, fora = cam[-1]
                h = Vector((fora.x, 0, fora.z)).normalized()
                cam += [(p + h * 0.1 + Vector((0, -desce * 0.55, 0)), h), (p + h * 0.55 + Vector((0, -desce, 0)), h)]
            self.mecha(cam, larg, junta, cor())

        # a franja: nasce na risca (do lado esquerdo dele) e atravessa a testa, até quase as sobrancelhas
        cair(0.45, 1.2, -0.85, 0.36, 2.3, 'mecha_franja_1', levanta=0.07)
        cair(0.5, 1.12, -0.25, 0.37, 2.1, 'mecha_franja_2', levanta=0.06)
        cair(0.6, 1.1, 0.5, 0.42, 1.8, 'mecha_franja_3', levanta=0.05)
        cair(0.75, 1.05, 1.05, 0.22, 1.9, 'mecha_franja_3', levanta=0.04)
        cair(0.2, 1.25, -1.15, 0.2, 2.0, 'mecha_franja_1', levanta=0.05)
        # o alto: mechas da coroa para os lados e para trás, com as pontas um pouco levantadas (bagunçado)
        for az in (1.35, 1.95, 2.55, 3.14, 3.75, 4.35, 4.95, 5.5):
            a0 = az + s.uniform(-0.3, 0.3)
            cair(a0, 1.4, az + s.uniform(-0.25, 0.25), 0.62 + s.uniform(-0.08, 0.08), 2.2, levanta=0.1)
        # os lados: por cima da orelha, viradas para trás
        for l in (1, -1):
            cair(l * 1.2, 0.85, l * 1.45, -0.12, 1.9, levanta=0.04)
            cair(l * 1.65, 0.9, l * 2.0, -0.4, 2.2, levanta=0.05)
        # atrás, em duas camadas: a de cima e a da nuca, solta até a gola (as mechas da nuca balançam no jogo)
        for az in (2.3, 2.72, 3.14, 3.56, 3.98):
            cair(az + s.uniform(-0.1, 0.1), 0.75, az, -0.5, 2.3, levanta=0.06)
        for junta, az in (('mecha_nuca_1', math.pi + 0.6), ('mecha_nuca_2', math.pi + 0.2), ('mecha_nuca_3', math.pi - 0.2),
                          ('mecha_nuca_4', math.pi - 0.6)):
            cair(az, 0.05, az, -0.6, 2.0, junta, levanta=0.03, desce=2.0 + s.uniform(-0.3, 0.3), passos=3)


def fotografar(pasta, meio_x):
    cena = bpy.context.scene
    cena.render.engine = 'BLENDER_WORKBENCH'
    cena.display.shading.light = 'STUDIO'
    cena.display.shading.color_type = 'TEXTURE'
    cena.display.shading.show_cavity = False
    cena.display.shading.show_specular_highlight = False
    cena.render.resolution_x, cena.render.resolution_y = 1500, 1000
    cena.world = bpy.data.worlds.new('fundo')
    cena.world.color = (0.035, 0.04, 0.06)
    cd = bpy.data.cameras.new('cam')
    cam = bpy.data.objects.new('cam', cd)
    cena.collection.objects.link(cam)
    cena.camera = cam
    # os dois juntos (o atual à esquerda de quem olha de frente) e a cabeça de cada um de perto
    vistas = [('corpo-frente', 0, 0.0, 4.6, 0.9), ('corpo-costas', math.pi, 0.0, 4.6, 0.9), ('corpo-lado', 0.9, 0.0, 4.6, 0.9)]
    for nome, x in (('atual', -meio_x), ('refinado', meio_x)):
        vistas += [(f'cabeca-{nome}-frente', 0, x, 1.0, 1.61), (f'cabeca-{nome}-lado', 0.9, x, 1.0, 1.61), (f'cabeca-{nome}-perfil', math.pi / 2, x, 1.0, 1.61), (f'cabeca-{nome}-costas', 2.5, x, 1.0, 1.61)]
    for nome, ang, x, dist, z in vistas:
        cd.lens = 50 if dist > 2 else 60
        alvo = Vector((x, 0, z))
        cam.location = alvo + Vector((math.sin(ang) * dist, -math.cos(ang) * dist, 0.05 * dist))
        cam.rotation_euler = (alvo - cam.location).to_track_quat('-Z', 'Y').to_euler()
        cena.render.filepath = os.path.join(pasta, f'agente-{nome}.png')
        bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    bpy.ops.wm.read_factory_settings(use_empty=True)
    modelo = Modelo()
    atual = modelo.montar('atual', False)
    refinado = modelo.montar('refinado', True)
    atual.location.x, refinado.location.x = -0.55, 0.55
    if args:
        fotografar(args[0], 0.55)
