/* Escala 5x2 · Restaurantes de exemplo (nomes inventados) para a pessoa ver o app funcionando antes de cadastrar a equipe dela. */
(function () {
  const ES = window.ES = window.ES || {};
  ES.exemplo = function () {
    const u1 = { id: 'ex-u1', nome: 'Sakura Sushi', aberto: [1, 1, 1, 1, 1, 1, 0], movimento: [0, 1, 1, 1, 2, 2, 1] };
    const u2 = { id: 'ex-u2', nome: 'Forno da Vila', aberto: [0, 1, 1, 1, 1, 1, 1], movimento: [1, 0, 1, 1, 2, 2, 2] };
    const p = (id, unidadeId, nome, funcao, entrada, folgas, extra = {}) =>
      ({ id, unidadeId, nome, funcao, entrada, jornadaMin: 504, intervaloMin: 60, folgas, excecoes: {}, ...extra });
    return {
      unidades: [u1, u2],
      pessoas: [
        p('ex-1', 'ex-u1', 'Rafael Tanaka', 'Sushiman', '14:00', [0, 6], { antes: { entrada: '16:00', saida: '00:20', intervaloMin: 60 } }),
        p('ex-2', 'ex-u1', 'Camila Duarte', 'Sushiman', '15:00', [1, 6]),
        p('ex-3', 'ex-u1', 'Diego Moreira', 'Aux. Sushiman', '15:00', [2, 6]),
        p('ex-4', 'ex-u1', 'Larissa Pires', 'Garçonete', '14:30', [0, 6]),
        p('ex-5', 'ex-u1', 'Thiago Barros', 'Garçom', '15:30', [3, 6]),
        p('ex-6', 'ex-u1', 'Patrícia Lemos', 'Caixa', '16:00', [1, 6]),
        p('ex-7', 'ex-u1', 'Sônia Ribeiro', 'Aux. Cozinha', '15:00', [2, 6]),
        p('ex-8', 'ex-u1', 'Marta Quintela', 'Faxineira', '07:30', [3, 6]),
        p('ex-9', 'ex-u2', 'Juliano Esteves', 'Pizzaiolo', '15:30', [0, 1]),
        p('ex-10', 'ex-u2', 'Bianca Rocha', 'Aux. Pizzaiolo', '15:30', [0, 2]),
        p('ex-11', 'ex-u2', 'Pedro Alencar', 'Barman', '16:00', [0, 3]),
        p('ex-12', 'ex-u2', 'Renata Fontes', 'Garçonete', '16:30', [0, 1]),
        p('ex-13', 'ex-u2', 'Lucas Prado', 'Garçom', '17:00', [0, 2]),
        p('ex-14', 'ex-u2', 'Vera Antunes', 'Gerente', '16:00', [0, 1]),
        p('ex-15', 'ex-u2', 'Hugo Matos', 'Motoboy', '17:00', [0, 3]),
        p('ex-16', 'ex-u2', 'Clara Vidal', 'Aux. Administrativo', '08:00', [5, 6])
      ]
    };
  };
})();
