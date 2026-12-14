# O estilo low poly dos objetos (11/dez): a receita que todo objeto segue, para o décimo sair igual ao primeiro.
# - a forma: peças simples (caixas, tubos, cones, perfis) com as faces chapadas, divididas em facetas e um pouco
#   tortas, as quinas lascadas;
# - a textura: em pixel, como o cenário (32 px por metro). Cada família (pedra, casca, musgo...) é uma textura de
#   32 x 32 = 1 m, e todas moram num atlas só (atlas.png): um material para todos os objetos. Cada face recebe a
#   textura projetada no plano dela, sem esticar: o "para cima" da textura segue o de cima do mundo (e o comprimento,
#   nos galhos); a face maior que 1 m é dividida antes, para caber numa célula do atlas;
# - o detalhe pequeno não é 3D (14/dez): o entalhe, o bordado, o emblema são pintados numa estampa (ESTAMPAS) que cobre
#   a face plana inteira; fica 3D só o que muda o contorno;
# - 1 unidade = 1 metro, o pé no chão (z = 0 no Blender, y = 0 no jogo).
# Roda dentro do Blender (bpy); o cemiterio.py usa.
import math
import os
import random

import bmesh
import bpy
from mathutils import Matrix, Vector

from texturas import N, pintar_todas

RAIZ = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
PINTADAS = os.path.join(RAIZ, 'modelos', 'lowpoly', 'texturas')

# as famílias: o PNG de cada uma (as pintadas aqui, em modelos/lowpoly/texturas/; ou as do cenário, em texturas/)
FAMILIAS = {
    'pedra': os.path.join(PINTADAS, 'pedra-lapide.png'),
    'pedra-musgo': os.path.join(PINTADAS, 'pedra-musgo.png'),
    'casca': os.path.join(PINTADAS, 'casca.png'),
    'musgo': os.path.join(PINTADAS, 'musgo.png'),
    'ferro': os.path.join(PINTADAS, 'ferro.png'),
    'marmore': os.path.join(PINTADAS, 'marmore.png'),
    'terra': os.path.join(PINTADAS, 'terra.png'),
    'madeira': os.path.join(PINTADAS, 'madeira.png'),
    'blocos': os.path.join(PINTADAS, 'blocos-pedra.png'),
    'telhas': os.path.join(PINTADAS, 'telhas.png'),
    'cera': os.path.join(PINTADAS, 'cera.png'),
    'pinho': os.path.join(PINTADAS, 'pinho.png'),
    'bronze': os.path.join(PINTADAS, 'bronze.png'),
    'vitral': os.path.join(PINTADAS, 'vitral.png'),  # o vitral da igreja: aceso também
    'ouro': os.path.join(PINTADAS, 'ouro.png'),
    'tecido': os.path.join(PINTADAS, 'tecido.png'),
    'folhas': os.path.join(PINTADAS, 'folhas.png'),
    'agua': os.path.join(PINTADAS, 'agua.png'),
    'luz': os.path.join(PINTADAS, 'vidro-aceso.png'),  # o que acende (o vidro do lampião): vai no material "luz"
    'penas': os.path.join(PINTADAS, 'penas.png'),  # o corvo do cenário (depois da luz: as células de antes não mudam)
    'folhas-flores': os.path.join(PINTADAS, 'folhas-flores.png'),  # 14/dez: o arbusto com as flores pintadas
    'estatua': os.path.join(PINTADAS, 'pedra-estatua.png'),  # 14/dez: as estátuas, lisas e no tom dos tijolos
}
CELULA = {nome: i for i, nome in enumerate(FAMILIAS)}
# 14/dez: 8 x 8 células (256 px), com lugar para as estampas; mudou aqui, muda o celula() do cemiterio.ts
COLS = 8
LINHAS = 8
# As estampas (14/dez, a pedido: o detalhe que era 3D vira pintura numa face plana): o desenho de uma face inteira (a
# cabeceira do banco, o pano do estandarte), pintado pelo modelo que usa. Cada uma ocupa um retângulo de células do
# atlas (cel = a coluna e a linha do canto de cima, tam = quantas células) e cobre um retângulo do modelo, em metros:
# u ao longo do eixo que o modelo dá e v na altura (z). pintar() devolve as linhas de pixels, de cima para baixo.
ESTAMPAS = {}


def estampa(nome, cel, tam, u, v, pintar):
    for i in range(tam[0]):
        for j in range(tam[1]):
            c = (cel[1] + j) * COLS + cel[0] + i
            if c < len(FAMILIAS) or any(c in e['celulas'] for e in ESTAMPAS.values()):
                raise ValueError(f'a estampa {nome} cai numa célula ocupada ({c})')
    ESTAMPAS[nome] = {'cel': cel, 'tam': tam, 'u': u, 'v': v, 'pintar': pintar,
                      'celulas': {(cel[1] + j) * COLS + cel[0] + i for i in range(tam[0]) for j in range(tam[1])}}


def no_pixel(nome, x, z):
    """O pixel (coluna, linha a partir de cima, em fração) de um ponto do modelo (u, z em metros) na estampa."""
    e = ESTAMPAS[nome]
    W, H = e['tam'][0] * N, e['tam'][1] * N
    return (x - e['u'][0]) / (e['u'][1] - e['u'][0]) * W, (e['v'][1] - z) / (e['v'][1] - e['v'][0]) * H
ACESAS = ('luz',)  # as famílias que vão no material luz (o jogo faz brilhar)
VIDROS = ('vitral',)  # as que vão no material vidro (14/dez, a pedido: o vitral sem o brilho, meio transparente; numa
# estampa, a transparência é o 4º número da pintura)
CABE = 0.98  # o maior lado de uma face (m) que cabe numa célula de 1 m


def atlas(caminho):
    """Pinta as texturas novas, junta todas no atlas e devolve os materiais que todos os objetos usam: o de tudo e o
    "luz" (a mesma imagem; o jogo faz brilhar o que usa este, como o luz_ do Blockbench)."""
    pintar_todas(PINTADAS)
    W, H = COLS * N, LINHAS * N
    px = [0.0] * (W * H * 4)
    for nome, arquivo in FAMILIAS.items():
        im = bpy.data.images.load(arquivo)
        if tuple(im.size) != (N, N):
            raise ValueError(f'{arquivo}: a textura tem que ter {N} x {N} px')
        p = list(im.pixels)
        c = CELULA[nome]
        col, lin = c % COLS, c // COLS
        y0 = H - (lin + 1) * N  # a linha 0 do atlas fica no alto (o Blender conta de baixo)
        for y in range(N):
            i0, j0 = y * N * 4, ((y0 + y) * W + col * N) * 4
            px[j0:j0 + N * 4] = p[i0:i0 + N * 4]
        bpy.data.images.remove(im)
    for nome, e in ESTAMPAS.items():
        linhas = e['pintar']()
        w, h = e['tam'][0] * N, e['tam'][1] * N
        if len(linhas) != h or any(len(l) != w for l in linhas):
            raise ValueError(f'a estampa {nome} tem que ter {w} x {h} px')
        x0, y0 = e['cel'][0] * N, H - (e['cel'][1] * N + h)
        for y in range(h):
            for x, c in enumerate(linhas[h - 1 - y]):  # o Blender conta de baixo
                j = ((y0 + y) * W + x0 + x) * 4
                # o 4º número, se vier, é o recorte (14/dez: as flores em planos; 0 = vazio, o jogo descarta)
                px[j:j + 4] = [c[0], c[1], c[2], c[3] if len(c) > 3 else 1.0]
    img = bpy.data.images.new('atlas', W, H, alpha=True)
    img.pixels = px
    img.filepath_raw = caminho
    img.file_format = 'PNG'
    img.save()
    mat = bpy.data.materials.new('atlas')
    mat.use_nodes = True
    nos = mat.node_tree.nodes
    bsdf = nos['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = 1.0
    tex = nos.new('ShaderNodeTexImage')
    tex.image = img
    tex.interpolation = 'Closest'  # vira NEAREST no glTF: o pixel duro, como o cenário
    mat.node_tree.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    luz = mat.copy()
    luz.name = 'luz'
    vidro = mat.copy()
    vidro.name = 'vidro'
    recorte = mat.copy()
    recorte.name = 'recorte'
    return mat, luz, vidro, recorte


class Modelo:
    """Um objeto: uma malha só, montada peça por peça; cada face lembra a família dela."""

    def __init__(self, nome, semente=1):
        self.nome = nome
        self.bm = bmesh.new()
        self.fam = self.bm.faces.layers.int.new('familia')
        self.sorte = random.Random(semente)
        self.eixo = {}  # face -> o comprimento do tubo dela (o "para cima" da textura nos galhos)
        self.de_tubo = set()  # os vértices dos tubos: a grade de 1 m não corta os galhos
        # cortar na grade do mundo e dividir as faces maiores que 1 m (a textura contínua). Desligado na peça que se repete
        # muito e cabe numa célula (a cerca, 13/dez): a face de 1 m pega a célula inteira, e a que passa um pouco estica a
        # última fileira de pixels, sem triângulo a mais
        self.cortar = True
        # repete (14/dez, o celular: a igreja era 9 mil triângulos de peças e 20 mil de cortes de 1 m): a textura se repete
        # dentro da célula no jogo (src/dev/prototipo/ar.ts, GLSL_ATLAS), e a face grande não precisa mais caber numa
        # célula; o corte fica numa grade de `passo` metros, só para a névoa (contada nos vértices) continuar macia
        self.repete = False
        self.passo = 4.0
        self.estampas = {}  # face -> (o nome da estampa, o eixo do u)
        self.recortes = set()  # as faces que vão no material recorte (14/dez: a crista de ferro; o vazio da pintura sai)

    # ---- as peças: cada uma devolve os vértices dela, para lascar e entortar só ela
    def caixa(self, fam, centro, tam, giro=(0, 0, 0), chanfro=0.02, torto=0.0, facetas=0):
        """Uma caixa (centro e tamanho em m; giro em graus, x y z). facetas = 1 divide cada face em 4 antes de entortar:
        a pedra ganha as facetas irregulares do low poly (em vez do chanfro)."""
        m = Matrix.Translation(Vector(centro)) @ _giro(giro) @ Matrix.Diagonal((*tam, 1)).to_4x4()
        r = bmesh.ops.create_cube(self.bm, size=1.0, matrix=m)
        verts = r['verts']
        if facetas:
            arestas = list({e for v in verts for e in v.link_edges})
            s = bmesh.ops.subdivide_edges(self.bm, edges=arestas, cuts=facetas, use_grid_fill=True)
            verts = [v for v in set(verts) | {v for v in s['geom'] if isinstance(v, bmesh.types.BMVert)} if v.is_valid]
            chanfro = 0
        self._acabar(verts, fam, chanfro, torto)
        return verts

    def tirar(self, verts, *lados):
        """Tira as faces da peça viradas para os lados dados (x y z, no Blender): as que ninguém vê (dentro do pilar, no chão)."""
        faces = {f for v in verts if v.is_valid for f in v.link_faces}
        for f in faces:
            f.normal_update()
        fora = [f for f in faces if any(f.normal.dot(Vector(l)) > 0.9 for l in lados)]
        bmesh.ops.delete(self.bm, geom=fora, context='FACES_ONLY')

    def estampar(self, verts, nome, eixo_u, *lados, centro=None):
        """As faces da peça viradas para os lados dados levam a estampa (os dois lados da cabeceira, a frente e o verso
        do pano): o u segue o eixo_u do modelo, o mesmo dos dois lados, para o desenho cair no lugar da forma. centro:
        o ponto de onde a estampa conta (_uv_da_estampa)."""
        for f in {f for v in verts if v.is_valid for f in v.link_faces}:
            f.normal_update()
            if any(f.normal.dot(Vector(l)) > 0.9 for l in lados):
                self.estampas[f] = (nome, Vector(eixo_u), Vector(centro) if centro is not None else None)

    def lascar(self, verts, perto, quanto):
        """Lasca a quina: os vértices perto do ponto (a 1/3 do caminho) entram para dentro, em direção ao meio da peça."""
        meio = sum((v.co for v in verts), Vector()) / len(verts)
        p = Vector(perto)
        alcance = max((v.co - p).length for v in verts) / 3
        for v in verts:
            d = (v.co - p).length
            if d < alcance:
                v.co += (meio - v.co).normalized() * quanto * (1 - d / alcance)

    def tubo(self, fam, pontos, raios, lados=5, torto=0.0, tampa=True, fase=0.0):
        """Um tubo contínuo pelos pontos (o tronco, o galho, a barra curva): um anel por ponto, ligados; sem emendas.
        Com 2 pontos e o raio do fim ~0, uma ponta (a lança, o telhado em pirâmide; fase = pi/4 alinha o quadrado)."""
        pts = [Vector(p) for p in pontos]
        aneis, tangentes = [], []
        u0 = None
        for i, p in enumerate(pts):
            t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            # o lado do anel segue o anterior (sem torcer o tubo)
            ref = u0 if u0 is not None else (Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0)))
            u = (ref - t * ref.dot(t)).normalized() if u0 is not None else t.cross(ref).normalized()
            v = t.cross(u)
            u0 = u
            tangentes.append(t)
            aneis.append([self.bm.verts.new(p + (u * math.cos(a) + v * math.sin(a)) * raios[i])
                          for a in (k / lados * math.tau + fase for k in range(lados))])
        for i, (a, b) in enumerate(zip(aneis, aneis[1:])):
            for k in range(lados):
                j = (k + 1) % lados
                self.eixo[self.bm.faces.new((a[k], a[j], b[j], b[k]))] = (tangentes[i] + tangentes[i + 1]).normalized()
        if tampa:
            self.bm.faces.new(list(reversed(aneis[0])))
            self.bm.faces.new(aneis[-1])
        verts = [v for anel in aneis for v in anel]
        self.de_tubo.update(verts)
        self._acabar(verts, fam, 0, torto)
        return verts

    def torno(self, fam, perfil, lados=8, fase=0.0, torto=0.0, centro=(0, 0, 0)):
        """Uma peça de torno (a bacia, a coluna, a taça): o perfil (raio, z) girado em volta do eixo z, sem tampas; o
        raio 0 fecha num ponto. Duas alturas iguais seguidas fazem um anel chato (a borda da bacia, a água)."""
        c = Vector(centro)
        aneis = []
        for r, z in perfil:
            if r < 1e-6:
                aneis.append([self.bm.verts.new(c + Vector((0, 0, z)))])
            else:
                aneis.append([self.bm.verts.new(c + Vector((r * math.cos(a), r * math.sin(a), z)))
                              for a in (k / lados * math.tau + fase for k in range(lados))])
        for a, b in zip(aneis, aneis[1:]):
            for k in range(lados):
                j = (k + 1) % lados
                if len(a) == 1:
                    self.bm.faces.new((a[0], b[j], b[k]))
                elif len(b) == 1:
                    self.bm.faces.new((a[k], a[j], b[0]))
                else:
                    self.bm.faces.new((a[k], a[j], b[j], b[k]))
        verts = [v for anel in aneis for v in anel]
        self._acabar(verts, fam, 0, torto)
        return verts

    def perfil(self, fam, pontos, y0, y1, centro=(0, 0, 0), giro=(0, 0, 0), torto=0.0):
        """Um perfil (pontos x z, de frente, no sentido anti-horário) puxado na profundidade, de y0 a y1: a lápide de
        topo redondo, a quebrada em dentes."""
        m = Matrix.Translation(Vector(centro)) @ _giro(giro)
        frente = [self.bm.verts.new(m @ Vector((x, y0, z))) for x, z in pontos]
        tras = [self.bm.verts.new(m @ Vector((x, y1, z))) for x, z in pontos]
        n = len(pontos)
        self.bm.faces.new(frente)
        self.bm.faces.new(list(reversed(tras)))
        for i in range(n):
            j = (i + 1) % n
            self.bm.faces.new((frente[i], frente[j], tras[j], tras[i]))
        # a frente e o fundo em triângulos de leque: entortar não deixa a face torta
        bmesh.ops.triangulate(self.bm, faces=[f for f in {f for v in frente + tras for f in v.link_faces} if len(f.verts) > 4])
        verts = frente + tras
        self._acabar(verts, fam, 0, torto)
        return verts

    def arco(self, n, cx, cz, rx, rz, a0=0.0, a1=math.pi):
        """Os pontos de um arco de elipse (x z), de a0 a a1: o topo redondo de uma lápide, o anel da cruz celta."""
        return [(cx + rx * math.cos(a0 + (a1 - a0) * i / (n - 1)), cz + rz * math.sin(a0 + (a1 - a0) * i / (n - 1))) for i in range(n)]

    def esfera(self, fam, centro, raio, torto=0.0):
        """Uma bola facetada (icosaedro dividido uma vez): a bola do pilar."""
        r = bmesh.ops.create_icosphere(self.bm, subdivisions=1, radius=raio, matrix=Matrix.Translation(Vector(centro)))
        verts = r['verts']
        self._acabar(verts, fam, 0, torto)
        return verts

    def _acabar(self, verts, fam, chanfro, torto):
        for f in {f for v in verts if v.is_valid for f in v.link_faces}:
            f[self.fam] = CELULA[fam]
        if chanfro > 0:
            arestas = list({e for v in verts for e in v.link_edges})
            r = bmesh.ops.bevel(self.bm, geom=arestas, offset=chanfro, segments=1, affect='EDGES', profile=0.5, clamp_overlap=True)
            verts = list(set(verts) | set(r['verts']))
            for f in r['faces']:
                f[self.fam] = CELULA[fam]
        if torto > 0:
            for v in verts:
                if v.is_valid:
                    v.co += Vector((self.sorte.uniform(-1, 1), self.sorte.uniform(-1, 1), self.sorte.uniform(-1, 1))) * torto

    # ---- a textura e gravar
    def _partir_grandes(self):
        """Divide as arestas maiores que uma célula do atlas, até toda face caber em 1 m."""
        maximo = self.passo if self.repete else 1.0
        for _ in range(6):
            longas = [e for e in self.bm.edges if e.calc_length() > maximo + 0.001]  # o pedaço da grade já cabe
            if not longas:
                return
            antes = {f: self.eixo.get(f) for f in self.bm.faces}
            bmesh.ops.subdivide_edges(self.bm, edges=longas, cuts=1, use_grid_fill=False)
            bmesh.ops.triangulate(self.bm, faces=[f for f in self.bm.faces if len(f.verts) > 4])
            # as faces novas herdam o eixo da vizinha que tinha (os galhos)
            for f in self.bm.faces:
                if f not in antes:
                    viz = [antes.get(g) for e in f.edges for g in e.link_faces if antes.get(g) is not None]
                    if viz:
                        self.eixo[f] = viz[0]

    def _grade_do_mundo(self):
        """Corta nos planos de cada metro inteiro (x, y e z) as faces grandes e todas as de blocos (até as facetas
        pequenas): cada pedaço cabe numa célula de 1 m do mundo, e a textura segue contínua de um pedaço para o vizinho
        (as paredes e os pilares de blocos, como o cenário). As pequenas das outras famílias não ganham triângulos."""
        lim = [(min(v.co[i] for v in self.bm.verts), max(v.co[i] for v in self.bm.verts)) for i in range(3)]
        p = self.passo if self.repete else 1.0  # repete: a grade larga, só para a névoa
        for eixo in range(3):
            normal = Vector([1.0 if i == eixo else 0.0 for i in range(3)])
            for k in range(math.floor(lim[eixo][0] / p) + 1, math.ceil(lim[eixo][1] / p)):
                faces = [f for f in self.bm.faces if not any(v in self.de_tubo for v in f.verts)
                         and (not self.repete and f[self.fam] == CELULA['blocos'] or max(e.calc_length() for e in f.edges) > (p - 0.02 if self.repete else CABE))]
                geom = list({v for f in faces for v in f.verts}) + list({e for f in faces for e in f.edges}) + faces
                ponto = Vector((0.0, 0.0, 0.0))
                ponto[eixo] = k * p
                bmesh.ops.bisect_plane(self.bm, geom=geom, dist=0.0001, plane_co=ponto, plane_no=normal)

    def texturizar(self):
        """O UV de cada face: o plano dela, em metros. A face que cabe na célula de 1 m do mundo usa essa célula (a
        textura contínua); a que não cabe (os galhos, as rampas) vai para uma posição sorteada dentro da célula."""
        if self.cortar:
            self._grade_do_mundo()
            self._partir_grandes()
        self.bm.normal_update()
        uv = self.bm.loops.layers.uv.verify()
        cima = Vector((0, 0, 1))
        for f in self.bm.faces:
            if f in self.estampas:
                self._uv_da_estampa(f, uv, *self.estampas[f])
                continue
            n = f.normal.copy()
            k = max(range(3), key=lambda i: abs(n[i]))
            if f not in self.eixo and abs(n[k]) > 0.96:
                # quase reta (a faceta torta): projeta pelo eixo do mundo, para não deslizar da vizinha
                n = Vector([math.copysign(1.0, n[i]) if i == k else 0.0 for i in range(3)])
            if f in self.eixo:
                v = self.eixo[f] - n * self.eixo[f].dot(n)
            elif abs(n.z) < 0.9:
                v = cima - n * n.z
            else:
                v = Vector((0, 1, 0)) - n * n.y  # o tampo: a textura olha para o fundo
            v.normalize()
            u = v.cross(n)
            pts = [(l.vert.co.dot(u), l.vert.co.dot(v)) for l in f.loops]
            if self.repete:
                self._uv_que_repete(f, uv, pts)
                continue
            u0, v0 = min(p[0] for p in pts), min(p[1] for p in pts)
            larg, alt = max(p[0] for p in pts) - u0, max(p[1] for p in pts) - v0
            if not self.cortar and max(larg, alt) > 1.03:
                # sem cortar (13/dez), a face maior que a célula pega a célula inteira, com os pixels maiores, em vez de
                # esticar a última fileira: serve para o que fica longe (os pinheiros)
                e = 1.0 / max(larg, alt)
                pts = [(a * e, b * e) for a, b in pts]
                u0, v0, larg, alt = u0 * e, v0 * e, larg * e, alt * e
            cu = math.floor(sum(p[0] for p in pts) / len(pts))
            cv = math.floor(sum(p[1] for p in pts) / len(pts))
            if f not in self.eixo and u0 - cu > -0.03 and u0 + larg - cu < 1.03 and v0 - cv > -0.03 and v0 + alt - cv < 1.03:
                du, dv = -cu, -cv  # a célula do mundo
            else:  # sorteada no que sobra (a mesma casca não repete o mesmo pedaço em todo galho)
                du = self.sorte.uniform(0, max(0.0, 1 - larg)) - u0
                dv = self.sorte.uniform(0, max(0.0, 1 - alt)) - v0
            c = f[self.fam]
            col, lin = c % COLS, c // COLS
            for l, (pu, pv) in zip(f.loops, pts):
                lu = min(1.0, max(0.0, pu + du)) * (N - 1) / N + 0.5 / N  # meio texel para dentro: não pega a vizinha
                lv = min(1.0, max(0.0, pv + dv)) * (N - 1) / N + 0.5 / N
                l[uv].uv = ((col + lu) / COLS, 1 - (lin + 1 - lv) / LINHAS)

    def _uv_que_repete(self, f, uv, pts):
        """O UV da face que repete: a célula e o ponto em metros, num número só por eixo (o jogo desfaz em ar.ts,
        GLSL_ATLAS): u = (coluna + 1) × 100 + 50 + metros; v = (linha + 1) × 100 + 50 − metros, no v do glTF (de cima).
        O plano em metros continua o da vizinha (a textura segue de uma face para a outra, como na grade de 1 m); o galho
        (o eixo dele) pega um pedaço sorteado, como antes."""
        du = dv = 0.0
        if f in self.eixo:
            du, dv = self.sorte.uniform(0, 1), self.sorte.uniform(0, 1)
        c = f[self.fam]
        col, lin = c % COLS, c // COLS
        for l, (pu, pv) in zip(f.loops, pts):
            vg = (lin + 1) * 100 + 50 - (pv + dv)
            l[uv].uv = ((col + 1) * 100 + 50 + pu + du, 1 - vg)  # o Blender guarda o v de baixo; o glTF vira

    def _uv_da_estampa(self, f, uv, nome, eixo_u, centro=None, salto=0):
        """centro (14/dez, as velas): o u e o v da estampa contados deste ponto, não da origem do modelo (a mesma vela
        pintada em todas as velas, em qualquer lugar). salto: voltas inteiras somadas ao u (a textura repete, o desenho
        é o mesmo): o jogo lê como o tempo da chama de cada vela."""
        e = ESTAMPAS[nome]
        w, h = e['tam']
        c = centro if centro is not None else Vector((0, 0, 0))
        for l in f.loops:
            lu = ((l.vert.co - c).dot(eixo_u) - e['u'][0]) / (e['u'][1] - e['u'][0])
            lv = (l.vert.co.z - c.z - e['v'][0]) / (e['v'][1] - e['v'][0])
            lu = min(1.0, max(0.0, lu)) * (w * N - 1) / (w * N) + 0.5 / (w * N)  # meio texel para dentro
            lv = min(1.0, max(0.0, lv)) * (h * N - 1) / (h * N) + 0.5 / (h * N)
            l[uv].uv = ((e['cel'][0] + lu * w) / COLS + salto, 1 - (e['cel'][1] + h - lv * h) / LINHAS)

    def objeto(self, mats):
        """Vira um objeto do Blender, com as faces chapadas e os materiais do atlas (o "luz" só se alguma face acende)."""
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        self.texturizar()
        # o material de cada face: 0 o de tudo, 1 o luz (acende), 2 o vidro (meio transparente), 3 o recorte; só entram
        # os usados
        tipo = [3 if f in self.recortes else 1 if f[self.fam] in [CELULA[a] for a in ACESAS]
                else 2 if f[self.fam] in [CELULA[a] for a in VIDROS] else 0 for f in self.bm.faces]
        malha = bpy.data.meshes.new(self.nome)
        self.bm.to_mesh(malha)
        self.bm.free()
        usados = sorted(set(tipo) | {0})
        for k in usados:
            malha.materials.append(mats[k])
        for p, k in zip(malha.polygons, tipo):
            p.use_smooth = False
            p.material_index = usados.index(k)
        ob = bpy.data.objects.new(self.nome, malha)
        bpy.context.scene.collection.objects.link(ob)
        return ob


def _giro(g):
    return (Matrix.Rotation(math.radians(g[2]), 4, 'Z') @ Matrix.Rotation(math.radians(g[1]), 4, 'Y') @ Matrix.Rotation(math.radians(g[0]), 4, 'X'))


def exportar(ob, caminho):
    """Grava só este objeto (ou estes, numa lista: as partes do corvo) num .glb (o y para cima, como o jogo)."""
    obs = ob if isinstance(ob, list) else [ob]
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.export_scene.gltf(filepath=caminho, export_format='GLB', use_selection=True, export_yup=True, export_apply=True,
                              export_texcoords=True, export_normals=True, export_materials='EXPORT', export_image_format='AUTO')


def triangulos(ob):
    return sum(len(p.vertices) - 2 for p in ob.data.polygons)
