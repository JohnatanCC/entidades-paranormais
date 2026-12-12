# O Matheus gerado por IA (13/dez, em teste): a malha que o Hunyuan3D fez da imagem frontal dele
# (modelos/testes/matheus-hunyuan.glb: 278 mil triângulos, sem cor, tudo junto) vira um modelo de jogo:
# - reduzida para poucos triângulos (o facetado do estilo vem daí), 1,75 m, os pés no chão;
# - pintada pela própria imagem (modelos/testes/matheus-frente.webp), projetada de frente: cada face pega a cor do ponto
#   da imagem onde ela aparece; as costas pegam a cor da frente (a camisa, a calça), menos a cabeça, que atrás é cabelo;
# - separada em partes: cabelo, cabeça, mãos, camisa, cinto, calça e botas (pela cor e pelo lugar no corpo).
# - presa no esqueleto do jogo (os mesmos nomes de junta do agente.bbmodel): as juntas medidas na malha, os pesos pela
#   distância a cada osso, e os braços e as pernas trazidos da pose A para a pose do jogo (retos para baixo);
# - com as peças do rosto que o jogo mexe (olhos, sobrancelhas, boca) por cima da pele, cada uma na junta dela.
# Sai modelos/testes/matheus-lowpoly.glb (as partes, o esqueleto, a cor nos vértices) e as fotos.
# Roda no Blender: blender -b --factory-startup -P tools/blender/matheus_ia.py -- <pasta das fotos>
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

AQUI = os.path.dirname(os.path.abspath(__file__))
TESTES = os.path.join(AQUI, '..', '..', 'modelos', 'testes')
ALTURA = 1.75
TRIANGULOS = 5000
PARTES = ('cabelo', 'cabeca', 'maos', 'camisa', 'cinto', 'calca', 'botas')

# onde cada coisa fica no corpo dele (m, com 1,75 m de altura), medido na imagem
GOLA, QUEIXO, SOBRANCELHA, ROSTO_X = 1.44, 1.50, 1.64, 0.075
CINTO = (1.0, 1.085)
CANO = 0.37     # o alto da bota


def carregar():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(TESTES, 'matheus-hunyuan.glb'))
    ob = next(o for o in bpy.data.objects if o.type == 'MESH')
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    me = ob.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bm.to_mesh(me)
    bm.free()
    # a malha da IA vem em degraus (ela é feita de cubinhos): alisar antes de reduzir, senão os degraus viram triângulos
    # tortos; reduzir igual dos dois lados; e juntar os triângulos que ficam no mesmo plano em facetas maiores
    mod = ob.modifiers.new('alisar', 'SMOOTH')
    mod.factor, mod.iterations = 0.5, 14
    bpy.ops.object.modifier_apply(modifier=mod.name)
    mod = ob.modifiers.new('reduzir', 'DECIMATE')
    mod.ratio = TRIANGULOS / max(len(me.polygons), 1)
    mod.use_symmetry, mod.symmetry_axis = True, 'X'
    bpy.ops.object.modifier_apply(modifier=mod.name)
    mod = ob.modifiers.new('facetas', 'DECIMATE')
    mod.decimate_type, mod.angle_limit = 'DISSOLVE', math.radians(6)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    mod = ob.modifiers.new('triangulos', 'TRIANGULATE')
    bpy.ops.object.modifier_apply(modifier=mod.name)
    # 1,75 m, os pés no chão, no meio
    zs = [v.co.z for v in me.vertices]
    xs = [v.co.x for v in me.vertices]
    esc = ALTURA / (max(zs) - min(zs))
    meio = (max(xs) + min(xs)) / 2
    for v in me.vertices:
        v.co = Vector(((v.co.x - meio) * esc, v.co.y * esc, (v.co.z - min(zs)) * esc))
    for p in me.polygons:
        p.use_smooth = False
    me.update()
    return ob


class Imagem:
    """A imagem frontal: onde está o personagem nela, e a cor em cada ponto (o fundo preenchido com a cor mais perto,
    para a borda do corpo não pegar o cinza)."""

    def __init__(self):
        img = bpy.data.images.load(os.path.join(TESTES, 'matheus-frente.webp'))
        w, h = img.size
        px = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)[::-1, :, :3]  # a linha 0 em cima
        fundo = np.median(np.concatenate([px[:8, :8].reshape(-1, 3), px[:8, -8:].reshape(-1, 3)]), axis=0)
        corpo = np.abs(px - fundo).max(axis=2) > 0.1
        linhas, colunas = np.where(corpo.any(axis=1))[0], np.where(corpo.any(axis=0))[0]
        self.caixa = (colunas[0], colunas[-1], linhas[0], linhas[-1])
        cor, tem = px.copy(), corpo.copy()
        for _ in range(24):  # o fundo pega a cor do vizinho que já tem
            for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
                viz, viz_tem = np.roll(cor, (dy, dx), axis=(0, 1)), np.roll(tem, (dy, dx), axis=(0, 1))
                novo = viz_tem & ~tem
                cor[novo], tem = viz[novo], tem | novo
        # borrada: cada face pega a cor da região dela, não a de um pixel (senão a pintura vira um mosaico)
        def borrar(m, vezes):
            for _ in range(vezes):
                m = (m + np.roll(m, 1, 0) + np.roll(m, -1, 0) + np.roll(m, 1, 1) + np.roll(m, -1, 1)) / 5
            return m
        self.cor, self.suave, self.w, self.h = borrar(cor, 5), borrar(cor, 14), w, h

    def em(self, x, z, largura, suave=False):
        """A cor (sRGB) do ponto do corpo (x de -largura/2 a +largura/2, z de 0 a ALTURA); suave: a da região."""
        x0, x1, y0, y1 = self.caixa
        u = x0 + (x / largura + 0.5) * (x1 - x0)
        v = y1 - (z / ALTURA) * (y1 - y0)
        return (self.suave if suave else self.cor)[int(min(max(v, 0), self.h - 1)), int(min(max(u, 0), self.w - 1))]


def parte(c, p, n):
    """De que parte é uma face: pela cor (sRGB) dela na imagem, onde ela está e para onde olha (n.y > 0 = para trás)."""
    r, g, b = c
    azul = b > r * 1.05 and b > g
    marrom = r > b * 1.35 and r > g * 1.1
    if p.z > GOLA:
        if azul and p.z < QUEIXO + 0.04:
            return 'camisa'
        if n.y > 0.15:
            return 'cabelo'  # a cabeça por trás é cabelo
        if abs(p.x) < ROSTO_X and QUEIXO - 0.02 < p.z < SOBRANCELHA and n.y < -0.2:
            return 'cabeca'  # o rosto: os olhos e as sobrancelhas escuros não são cabelo
        return 'cabeca' if r > 0.56 else 'cabelo'
    if p.z < CANO + 0.08 and not (g > r * 0.92):
        return 'botas'
    if abs(p.x) > 0.22 and p.z > 0.6:  # o braço em pose A: a mão, ou a manga (o punho dourado é da camisa)
        return 'maos' if (p.z < 1.0 and not azul) else 'camisa'
    if CINTO[0] < p.z < CINTO[1] and abs(p.x) < 0.22 and (marrom or (r > 0.6 and b < 0.4)):
        return 'cinto'
    if p.z > CINTO[1] or (azul and p.z > CINTO[0]):
        return 'camisa'
    return 'calca' if p.z > CANO else 'botas'


LINEAR = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def objeto(nome, malha):
    """A malha na cena, com a cor dos vértices como cor do material (para o glb levar)."""
    malha.color_attributes.active_color = malha.color_attributes['cor']
    malha.color_attributes.render_color_index = 0
    ob = bpy.data.objects.new(nome, malha)
    bpy.context.scene.collection.objects.link(ob)
    mt = bpy.data.materials.new(nome)
    mt.use_nodes = True
    no = mt.node_tree.nodes.new('ShaderNodeVertexColor')
    no.layer_name = 'cor'
    mt.node_tree.links.new(no.outputs['Color'], mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    malha.materials.append(mt)
    return ob


def pintar_e_separar(ob):
    img = Imagem()
    me = ob.data
    largura = max(v.co.x for v in me.vertices) - min(v.co.x for v in me.vertices)
    bm = bmesh.new()
    bm.from_mesh(me)
    cor = bm.loops.layers.float_color.new('cor')
    linear = LINEAR
    de, amostra = {}, {}
    for f in bm.faces:
        p = f.calc_center_median()
        amostra[f] = img.em(p.x, p.z, largura)
        de[f] = parte(amostra[f], p, f.normal)
    # as faces soltas no meio de outra parte passam para a parte dos vizinhos
    for _ in range(3):
        novo = {}
        for f in bm.faces:
            viz = [de[g] for e in f.edges for g in e.link_faces if g is not f]
            if viz and viz.count(de[f]) == 0:
                novo[f] = max(set(viz), key=viz.count)
        de.update(novo)
    conta = {q: sum(1 for f in bm.faces if de[f] == q) for q in PARTES}
    # a cor: cada parte tem a cor dela (a do meio das faces que olham para a frente); quem olha para a frente puxa um
    # pouco para a cor da imagem naquele ponto (a pintura: as sombras, os cadarços), o rosto puxa quase tudo; o resto fica
    # na cor da parte (as costas não levam o desenho da frente). O dourado (os punhos, a fivela) fica onde estiver.
    base = {}
    for q in PARTES:
        cs = [amostra[f] for f in bm.faces if de[f] == q and f.normal.y < -0.3 and parte(amostra[f], f.calc_center_median(), f.normal) == q]
        base[q] = np.median(np.array(cs), axis=0) if cs else np.array((0.5, 0.5, 0.5))
    puxa = {'cabeca': 0.55, 'botas': 0.35}
    for f in bm.faces:
        p = f.calc_center_median()
        c, b = amostra[f], base[de[f]]
        if True:  # a cor da região (os olhos e a boca são peças por cima: a pele não leva as manchas deles)
            c = img.em(p.x, p.z, largura, suave=True) if not (c[0] > 0.6 and c[1] > 0.42 and c[2] < 0.35) else c
        ouro = c[0] > 0.6 and c[1] > 0.42 and c[2] < 0.35 and de[f] in ('camisa', 'cinto')
        k = 1.0 if (ouro or de[f] == 'maos') else (puxa.get(de[f], 0.3) * min(1.0, max(0.0, -f.normal.y * 1.6)))  # as mãos são iguais dos dois lados: a luva e os dedos
        c = b + (c - b) * k
        for laco in f.loops:
            laco[cor] = (linear(float(c[0])), linear(float(c[1])), linear(float(c[2])), 1.0)
    # cada parte vira um objeto
    partes = []
    for q in PARTES:
        b2 = bm.copy()
        bmesh.ops.delete(b2, geom=[f2 for f, f2 in zip(bm.faces, b2.faces) if de[f] != q], context='FACES')
        m2 = bpy.data.meshes.new(q)
        b2.to_mesh(m2)
        b2.free()
        partes.append(objeto(q, m2))
    bm.free()
    bpy.data.objects.remove(ob)
    print('matheus low poly:', sum(conta.values()), 'triângulos;', ', '.join(f'{q} {n}' for q, n in conta.items()))
    return partes


# ---- o esqueleto do jogo ----
LADOS = (('e', 1), ('d', -1))  # o lado e é o +x, como no agente.bbmodel
BRACO_FORA, COXA_X, PERNA_X = 0.03, 0.08, 0.095  # na pose do jogo: o punho um pouco para fora do ombro; o quadril e o pé
OLHO = (0.028, 1.612)  # onde ficam no rosto (m), medido na imagem
SOBRANCELHA_Z, BOCA_Z = 1.628, 1.556
POSE_DE_TESTE = (('braco_e', 'X', -60), ('antebraco_e', 'X', -55), ('braco_d', 'X', 25), ('coxa_d', 'X', -40), ('canela_d', 'X', 50),
                 ('coxa_e', 'X', 15), ('tronco', 'Z', -12), ('cabeca', 'Z', 25))


def juntas(P):
    """Onde ficam as juntas na malha (ainda em pose A), medido nos vértices."""
    def meio(cond, padrao):
        v = P[cond]
        return v.mean(axis=0) if len(v) else np.array(padrao, dtype=float)
    x, z = P[:, 0], P[:, 2]
    y_em = lambda h: float(P[(np.abs(x) < 0.1) & (np.abs(z - h) < 0.04)][:, 1].mean())
    J = {'raiz': np.zeros(3)}
    for nome, h in (('quadril', 0.93), ('tronco', 1.08), ('pescoco', 1.45), ('cabeca', 1.5)):
        J[nome] = np.array((0, y_em(h), h))
    J['topo'] = np.array((0, J['cabeca'][1], 1.72))
    for l, s in LADOS:
        ombro = meio((s * x > 0.14) & (s * x < 0.21) & (z > 1.34) & (z < 1.42), (s * 0.17, 0, 1.39))
        ombro[0], ombro[2] = s * 0.17, 1.39
        pulso = meio((s * x > 0.26) & (z > 0.96) & (z < 1.02), (s * 0.33, 0, 0.99))
        m = (ombro + pulso) / 2
        J['braco_' + l], J['mao_' + l] = ombro, pulso
        J['antebraco_' + l] = meio((np.linalg.norm(P - m, axis=1) < 0.07) & (s * x > 0.2), m)
        J['ponta_' + l] = meio((s * x > 0.26) & (z < 0.77), (s * 0.37, 0, 0.74))
        J['coxa_' + l] = np.array((s * COXA_X, J['quadril'][1], 0.93))
        J['canela_' + l] = meio((s * x > 0.02) & (s * x < 0.22) & (z > 0.5) & (z < 0.56), (s * 0.12, 0, 0.53))
        pe = meio((s * x > 0.04) & (s * x < 0.27) & (z > 0.14) & (z < 0.2), (s * 0.17, 0, 0.17))
        pe[2] = 0.1
        J['pe_' + l], J['dedo_' + l] = pe, pe + np.array((0, -0.13, -0.07))
    return J


def ossos(J):
    """Cada osso: de onde até onde, o raio do corpo em volta dele e o achatamento (o tronco é mais largo que fundo)."""
    O = {'quadril': ('quadril', 'tronco', 0.085, 0.55), 'tronco': ('tronco', 'pescoco', 0.085, 0.55),
         'pescoco': ('pescoco', 'cabeca', 0.03, 1), 'cabeca': ('cabeca', 'topo', 0.08, 1)}
    for l, _ in LADOS:
        O['braco_' + l] = ('braco_' + l, 'antebraco_' + l, 0.03, 1)
        O['antebraco_' + l] = ('antebraco_' + l, 'mao_' + l, 0.03, 1)
        O['mao_' + l] = ('mao_' + l, 'ponta_' + l, 0.03, 1)
        O['coxa_' + l] = ('coxa_' + l, 'canela_' + l, 0.05, 1)
        O['canela_' + l] = ('canela_' + l, 'pe_' + l, 0.04, 1)
        O['pe_' + l] = ('pe_' + l, 'dedo_' + l, 0.04, 1)
    return O


def pesos(P, parte_, J):
    """O peso de cada vértice em cada osso: os dois ossos mais perto dos que podem mexer naquela região do corpo."""
    O = ossos(J)
    nomes = list(O)
    x, z = P[:, 0], P[:, 2]
    D = np.full((len(P), len(nomes)), np.inf)
    braco = (np.abs(x) > 0.22) & (z > 0.6)
    perna = ~braco & (z < 0.9)
    for i, n in enumerate(nomes):
        a, b, raio, sx = O[n]
        e = np.array((sx, 1, 1))
        pa, ab = (P - J[a]) * e, (J[b] - J[a]) * e
        t = np.clip(pa @ ab / (ab @ ab), 0, 1)
        d = np.maximum(np.linalg.norm(pa - t[:, None] * ab, axis=1) - raio, 0)
        if parte_ == 'cabelo':
            pode = np.full(len(P), n == 'cabeca')
        elif parte_ == 'cabeca':
            pode = np.full(len(P), n in ('cabeca', 'pescoco'))
        else:
            lado = n[-2:] in ('_e', '_d')
            meu = ~lado | ((x >= 0) == n.endswith('_e'))
            tipo = n.split('_')[0]
            pode = meu & np.where(braco, tipo in ('braco', 'antebraco', 'mao'),
                                  np.where(perna, tipo in ('quadril', 'coxa', 'canela', 'pe'), tipo in ('quadril', 'tronco', 'pescoco', 'braco', 'coxa')))
        D[:, i] = np.where(pode, d, np.inf)
    W = 1 / (D + 0.01) ** 3
    corte = np.sort(W, axis=1)[:, -2][:, None]  # só os dois maiores
    W = np.where(W >= corte, W, 0)
    return nomes, W / W.sum(axis=1, keepdims=True)


def giro_de_lado(P, eixo, d, s):
    """Gira os pontos em volta do eixo de frente para trás que passa em eixo: d > 0 abre o membro para fora (lado s)."""
    Q = P.copy()
    rx, rz = (P[..., 0] - eixo[0]) * s, P[..., 2] - eixo[2]
    Q[..., 0] = eixo[0] + s * (rx * math.cos(d) - rz * math.sin(d))
    Q[..., 2] = eixo[2] + rz * math.cos(d) + rx * math.sin(d)
    return Q


def prender(partes):
    """Prende as partes no esqueleto do jogo e traz os braços e as pernas da pose A para a pose do jogo."""
    pontos = {o: np.array([v.co[:] for v in o.data.vertices]) for o in partes}
    J = juntas(np.concatenate(list(pontos.values())))
    # quanto cada membro gira para ficar reto para baixo
    giros = {}
    for l, s in LADOS:
        for raiz_, ponta, fora, filhos in (('braco_' + l, 'mao_' + l, BRACO_FORA, ('antebraco_', 'mao_', 'ponta_')),
                                           ('coxa_' + l, 'pe_' + l, PERNA_X - COXA_X, ('canela_', 'pe_', 'dedo_'))):
            v = J[ponta] - J[raiz_]
            d = math.atan2(fora, math.hypot(v[0], v[2])) - math.atan2(s * v[0], -v[2])
            for tipo in (raiz_[:-1],) + filhos:
                giros[tipo + l] = (J[raiz_].copy(), d, s)
    pesos_de = {o: pesos(P, o.name, J) for o, P in pontos.items()}
    # os pesos alisados pela malha (senão a dobra do ombro e do joelho rasga em pontas); os vértices que duas partes
    # dividem contam como um só, para as partes não se separarem ao dobrar
    chave, quem = {}, {}
    for o, P in pontos.items():
        quem[o] = np.array([chave.setdefault(tuple(np.round(p, 5)), len(chave)) for p in P])
    nomes = pesos_de[partes[0]][0]
    G, conta = np.zeros((len(chave), len(nomes))), np.zeros(len(chave))
    for o in partes:
        np.add.at(G, quem[o], pesos_de[o][1])
        np.add.at(conta, quem[o], 1)
    G /= conta[:, None]
    lig = np.concatenate([quem[o][np.array([e.vertices[:] for e in o.data.edges])] for o in partes])
    duro = np.zeros(len(chave), dtype=bool)  # o cabelo e a cabeça não entram: mexem com a cabeça, inteiros
    for o in partes:
        if o.name in ('cabelo', 'cabeca'):
            duro[quem[o]] = True
    for _ in range(4):
        soma, n = np.zeros_like(G), np.zeros(len(chave))
        for a_, b_ in ((0, 1), (1, 0)):
            np.add.at(soma, lig[:, a_], G[lig[:, b_]])
            np.add.at(n, lig[:, a_], 1)
        G = np.where(duro[:, None], G, (G + soma / np.maximum(n, 1)[:, None]) / 2)
    for o, P in pontos.items():
        W = G[quem[o]]
        W = np.where(W >= np.sort(W, axis=1)[:, -4][:, None], W, 0)  # no máximo 4 ossos por vértice (o glTF)
        W /= W.sum(axis=1, keepdims=True)
        Q = P.copy()
        for i, n in enumerate(nomes):
            if n in giros:
                Q += W[:, i:i + 1] * (giro_de_lado(P, *giros[n]) - P)
        for v, q in zip(o.data.vertices, Q):
            v.co = q
        pesos_de[o] = (nomes, W)
    for n, g in giros.items():
        if not n.startswith(('braco_', 'coxa_')):
            J[n] = giro_de_lado(J[n], *g)
    # a armadura: as juntas do agente.bbmodel
    dados = bpy.data.armatures.new('esqueleto')
    arm = bpy.data.objects.new('matheus', dados)
    bpy.context.scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='EDIT')
    def osso(nome, a, b, pai):
        e = dados.edit_bones.new(nome)
        e.head, e.tail, e.parent = Vector(a), Vector(b), (dados.edit_bones[pai] if pai else None)
    osso('raiz', (0, J['quadril'][1], 0), (0, J['quadril'][1], 0.1), None)
    O = ossos(J)
    pais = {'quadril': 'raiz', 'tronco': 'quadril', 'pescoco': 'tronco', 'cabeca': 'pescoco'}
    for l, _ in LADOS:
        pais.update({'braco_' + l: 'tronco', 'antebraco_' + l: 'braco_' + l, 'mao_' + l: 'antebraco_' + l,
                     'coxa_' + l: 'quadril', 'canela_' + l: 'coxa_' + l, 'pe_' + l: 'canela_' + l})
    for n in pais:  # os pais vêm antes dos filhos
        osso(n, J[O[n][0]], J[O[n][1]], pais[n])
    # os dedos: só as juntas (a mão ainda é uma peça só; o jogo procura as juntas pelo nome)
    for l, _ in LADOS:
        mao, v = J['mao_' + l], J['ponta_' + l] - J['mao_' + l]
        for i, n in enumerate(('indicador', 'medio', 'anelar', 'minimo', 'polegar')):
            de = mao + v * (0.3 if n == 'polegar' else 0.55) + np.array((0, -0.035 if n == 'polegar' else (i - 1.5) * 0.018, 0))
            osso(f'{n}_{l}', de, de + v * 0.22, 'mao_' + l)
            osso(f'{n}_ponta_{l}', de + v * 0.22, de + v * 0.4, f'{n}_{l}')
    # o rosto: as peças que o jogo mexe, por cima da pele (um raio de frente acha a pele naquele ponto)
    arvores = [BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices], [p.vertices[:] for p in o.data.polygons])
               for o in partes if o.name in ('cabeca', 'cabelo')]
    def pele(px, pz):
        ys = [a.ray_cast(Vector((px, -1, pz)), Vector((0, 1, 0)))[0] for a in arvores]
        return min((p.y for p in ys if p), default=-0.1)
    bm = bmesh.new()
    cor, junta = bm.loops.layers.float_color.new('cor'), bm.verts.layers.int.new('junta')
    pecas, fundo = [], {}  # fundo: a frente da pele atrás de cada peça (a íris fica na frente do branco do olho)
    def peca(nome, cx, cz, larg, alt, tom, frente, sobe=0.0, sobre=None):
        """Uma plaquinha virada para a frente; sobe: quanto a ponta de fora fica mais alta que a de dentro; sobre: a
        peça em cima da qual ela fica (a íris no olho: é filha dela e fica na frente)."""
        if nome not in pecas:
            pecas.append(nome)
            osso(nome, (cx, pele(cx, cz), cz), (cx, pele(cx, cz), cz + 0.02), sobre or 'cabeca')
        lado = 1 if cx >= 0 else -1
        y = fundo.setdefault(sobre or nome, min(pele(cx + dx, cz + dz) for dx in (-larg / 2, 0, larg / 2) for dz in (-alt / 2, alt / 2)) - 0.002) - frente
        vs = []
        for dx, dz in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            v = bm.verts.new((cx + dx * larg / 2, y, cz + dz * alt / 2 + sobe * dx * lado / 2))
            v[junta] = pecas.index(nome)
            vs.append(v)
        for laco in bm.faces.new(vs).loops:
            laco[cor] = tuple(LINEAR(c) for c in tom) + (1.0,)
    for l, s in LADOS:
        peca('olho_' + l, s * OLHO[0], OLHO[1], 0.024, 0.011, (0.8, 0.77, 0.7), 0)
        peca('iris_' + l, s * OLHO[0], OLHO[1], 0.011, 0.011, (0.2, 0.11, 0.06), 0.0015, sobre='olho_' + l)
        peca('sobrancelha_' + l, s * (OLHO[0] + 0.002), SOBRANCELHA_Z, 0.032, 0.007, (0.17, 0.09, 0.06), 0.002, 0.006)
    peca('boca', 0, BOCA_Z, 0.028, 0.005, (0.3, 0.13, 0.1), 0)
    bpy.ops.object.mode_set(mode='OBJECT')
    malha = bpy.data.meshes.new('rosto')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for v in bm.verts:
        v.index  # (a ordem dos vértices é a da criação)
    de_quem = [pecas[v[junta]] for v in bm.verts]
    bm.verts.layers.int.remove(junta)
    bm.to_mesh(malha)
    bm.free()
    rosto = objeto('rosto', malha)
    for n in pecas:
        rosto.vertex_groups.new(name=n).add([i for i, q in enumerate(de_quem) if q == n], 1.0, 'REPLACE')
    # os grupos de vértices e o modificador
    for o, (nomes, W) in pesos_de.items():
        for i, n in enumerate(nomes):
            g = None
            for vi in np.nonzero(W[:, i] > 0.001)[0]:
                g = g or o.vertex_groups.new(name=n)
                g.add([int(vi)], float(W[vi, i]), 'REPLACE')
    for o in partes + [rosto]:
        o.parent = arm
        o.modifiers.new('esqueleto', 'ARMATURE').object = arm
        o.data.update()
    print('esqueleto:', len(dados.bones), 'juntas;', ', '.join(f'{n} {np.round(J[n], 2).tolist()}' for n in ('braco_e', 'antebraco_e', 'mao_e', 'coxa_e', 'canela_e', 'pe_e')))
    return arm


def posar(arm, giros):
    """Gira as juntas (o eixo é o do mundo), dos pais para os filhos: para ver se a malha dobra direito."""
    for nome, eixo, graus in giros:
        osso = arm.pose.bones[nome]
        c = osso.head.copy()
        osso.matrix = Matrix.Translation(c) @ Matrix.Rotation(math.radians(graus), 4, eixo) @ Matrix.Translation(-c) @ osso.matrix
        bpy.context.view_layer.update()


def fotografar(pasta, modos=(('pintado', 'VERTEX'), ('partes', 'RANDOM'))):
    cena = bpy.context.scene
    cena.render.engine = 'BLENDER_WORKBENCH'
    cena.display.shading.light = 'STUDIO'
    cena.display.shading.show_cavity = False
    cena.display.shading.show_specular_highlight = False
    cena.render.resolution_x, cena.render.resolution_y = 1000, 1000
    cena.world = bpy.data.worlds.new('fundo')
    cena.world.color = (0.035, 0.04, 0.06)
    cd = bpy.data.cameras.new('cam')
    cam = bpy.data.objects.new('cam', cd)
    cena.collection.objects.link(cam)
    cena.camera = cam
    cd.lens = 50
    corpo, rosto = Vector((0, 0, 0.88)), Vector((0, 0, 1.6))
    # pintado (a cor da imagem) e as partes (uma cor por parte, para ver a separação)
    for modo, tipo in modos:
        cena.display.shading.color_type = tipo
        for nome, ang, dist, alvo in (('frente', 0, 4.6, corpo), ('tres-quartos', 0.8, 4.6, corpo), ('costas', math.pi, 4.6, corpo),
                                      ('rosto', 0.35, 1.3, rosto), ('nuca', 2.6, 1.3, rosto)):
            cam.location = alvo + Vector((math.sin(ang) * dist, -math.cos(ang) * dist, 0.05 * dist))
            cam.rotation_euler = (alvo - cam.location).to_track_quat('-Z', 'Y').to_euler()
            cena.render.filepath = os.path.join(pasta, f'ia-{modo}-{nome}.png')
            bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    arm = prender(pintar_e_separar(carregar()))
    bpy.ops.export_scene.gltf(filepath=os.path.join(TESTES, 'matheus-lowpoly.glb'), export_format='GLB')
    if args:
        fotografar(args[0])
        posar(arm, POSE_DE_TESTE)
        fotografar(args[0], (('pose', 'VERTEX'),))
