// Os itens que caem no chão (itens/Itens.tsx; 10/dez): a caixinha de cartuchos de Demantino e o kit médico.
//   vale = quanto cada um dá (os cartuchos: na reserva da escopeta; o kit: kits)
//   pega = de quão perto (m, no chão) o agente pega passando por cima; alto = acima de quanto do pé dele (m) o item está
//     "no alto" (em cima de uma mesa) e só sai com E; alcance = de quão perto (m) o E pega
//   max = quantos ficam no chão ao mesmo tempo (cheio, o mais velho some); gira = rad/s; boia = o sobe e desce (m)
//   brilho = o pulso do que acende (rad/s, o mínimo e o máximo); luz = a luz fixa do modelo (para ser visto no escuro)
//   cai = s caindo do ponto onde soltou até o chão (o pulinho)
export const ITENS = {
  cartuchos: { vale: 4 },
  kit: { vale: 1 },
  pega: 0.75, alto: 0.45, alcance: 1.6,
  max: 12, gira: 1.6, boia: 0.04,
  brilho: { ritmo: 3.5, min: 0.7, max: 1.6 },
  luz: 0.55,
  cai: 0.35,
}

// Quem solta o quê (decidido em 10/dez): a chance de cair um item e, caindo, a chance de ser cartuchos (senão, o kit).
//   basico = a Sombra e a Asa espectral; fantasma = o Manto, o Devora espectros e o Asa do terror (sempre soltam)
export const SOLTA = {
  basico: 0.12, fantasma: 1,
  cartuchos: 0.7,
}
