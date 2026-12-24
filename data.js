/* Yamat · catalogo del prototipo.
   Solo fatti veri: nomi, prezzi, opzioni e testi presi dal negozio Wix il 29/9/2026 (stores v1).
   page = la pagina statica della candela (la genera build_pagine.mjs da prodotto.html); wid = id del prodotto nel negozio Wix: il carrello del sito (yamat.js) lo usa per parlare col negozio. */
window.YAMAT = {
  /* checkout 'whatsapp': l'ordine parte come messaggio WhatsApp già scritto (yamat.js). Senza questa riga il sito userebbe la cassa Wix. */
  checkout: 'whatsapp',
  whatsapp: '393933325473',
  shop: 'https://www.yamatcandle.com',
  products: [
    {
      id: 'kora', card: 'r/s01-X_kora_v1.jpg', page: 'kora.html', wid: '930f4fd8-b8b5-bc59-b994-eb10d7e88ad8', name: 'Kora', price: '79,99', wix: 'yamat-candle-kora', kind: 'cemento', tappa: 1,
      line: 'Il ceppo di muschio', short: 'Resina, muschio, pino',
      lead: 'La candela del bosco d’inverno.',
      body: 'Note di resina, muschio e pino, calde e profonde, che riempiono la stanza come l’aria di una baita dopo la neve. Il vaso è modellato a mano, il coperchio è sigillato con la ceralacca, lo stoppino è in legno e crepita piano mentre brucia, come un piccolo camino.',
      notes: ['Resina', 'Muschio', 'Pino'],
      options: [['Vaso', ['Grigio scuro', 'Grigio salvia', 'Gold edition, foglia d’oro']], ['Colore della cera', ['Caffè', 'Grigio blu notte']]],
      facts: [['Vaso', 'Cemento modellato a mano'], ['Cera', 'Soia'], ['Stoppino', 'Legno a croce'], ['Confezione', 'Elegante, inclusa']],
      tag: 'Edizione limitata',
      img: 'shop/kora.jpg',
      gallery: ['r/s01-X_kora_v1.jpg', 'r/s01-A_kora_v2.jpg', 'g/kora_1.jpg', 'g/kora_3.jpg', 'r/s01-B_kora_v1.jpg', 'g/kora_5.jpg']
    },
    {
      id: 'ovale', card: 't5.jpg', page: 'ovale-double-04.html', wid: '79591adb-b83f-52b6-77b3-28298d15a030', name: 'Ovale Double .04', price: '89,99', wix: 'yamat-double-04', kind: 'cemento', tappa: 5,
      line: 'La radura', short: 'Due stoppini in legno',
      lead: 'Due fiamme in un solo vaso.',
      body: 'Un vaso ovale in cemento modellato a mano, con due stoppini in legno che bruciano e crepitano insieme. Pensata per le stanze grandi, dove una fiamma sola non basta.',
      notes: ['Melograno', 'Pesca rossa', 'Ylang-ylang'],
      options: [['Vaso', ['Grigio', 'Grigio salvia']], ['Colore della cera', ['Verde', 'Panna', 'Azzurro']], ['Profumo', ['Melograno, pesca rossa, ylang-ylang', 'Mosto d’uva, orchidea', 'Pesca bianca, uva bianca']]],
      facts: [['Vaso', 'Cemento ovale, modellato a mano'], ['Cera', 'Soia'], ['Stoppino', 'Doppio, in legno'], ['Per', 'Stanze ampie']],
      tag: 'Pochi pezzi',
      img: 'shop/ovale.jpg',
      gallery: ['g/ovale_0.jpg', 't5.jpg', 'g/ovale_1.jpg']
    },
    {
      id: 'c01', card: 'r/c01_lotto.jpg', page: 'candela-01.html', wid: 'c8539b66-7a44-fe18-affc-afec4be8562a', name: 'Candela .01', price: '49,99', wix: 'yamat-candle-03', kind: 'cemento', tappa: 2,
      line: 'Tra le radici del faggio', short: 'Cemento, soia, legno',
      lead: 'La forma più essenziale di Yamat.',
      body: 'Un vaso in cemento modellato a mano, cera di soia e uno stoppino in legno che crepita piano mentre brucia. Il coperchio è di cemento, come il vaso: stessa materia, stessa mano.',
      notes: ['Pesca bianca', 'Uva bianca'],
      options: [['Vaso', ['Grigio', 'Grigio salvia']], ['Colore della cera', ['Celeste', 'Panna', 'Verde acqua']], ['Profumo', ['Melograno, pesca rossa, ylang-ylang', 'Pesca bianca, uva bianca', 'Mosto d’uva, orchidea']]],
      facts: [['Vaso', 'Cemento resistente al calore'], ['Coperchio', 'Cemento, come il vaso'], ['Cera', 'Soia'], ['Stoppino', 'Legno a croce']],
      img: 'shop/c01.jpg',
      gallery: ['g/c01_0.jpg', 'r/s02-A_01-02D_v2.jpg', 'g/c01_1.jpg', 't2.jpg']
    },
    {
      id: 'c02d', card: 'r/s02-B_02D_v2.jpg', page: 'candela-02d.html', wid: 'df19c1f7-07d8-a265-42f8-e8dfa824cc6e', name: 'Candela .02D', price: '49,99', wix: 'yamat-candle-01', kind: 'cemento', tappa: 2,
      line: 'Tra le radici del faggio', short: 'Cemento, soia, legno',
      lead: 'Il quadrato scuro, col suo coperchio di legno.',
      body: 'Un vaso quadrato in cemento resistente al calore, modellato a mano, con cera di soia e uno stoppino in legno che crepita piano mentre brucia.',
      notes: ['Melograno', 'Pesca rossa', 'Ylang-ylang'],
      options: [['Vaso', ['Grigio', 'Grigio salvia']], ['Colore della cera', ['Panna', 'Azzurro', 'Verde']], ['Profumo', ['Pesca bianca, fico, uva bianca', 'Melograno, pesca rossa, ylang-ylang', 'Mosto d’uva, orchidea, fico']]],
      facts: [['Vaso', 'Cemento resistente al calore'], ['Coperchio', 'Legno massello'], ['Cera', 'Soia'], ['Stoppino', 'Legno a croce']],
      img: 'shop/c02d.jpg',
      gallery: ['g/c02d_0.jpg', 'r/s02-B_02D_v2.jpg', 'g/c02d_1.jpg', 'g/c02d_3.jpg']
    },
    {
      id: 'trilogy', page: 'trilogy-flames.html', wid: '7b2c8171-f407-1599-63ed-c3f9b586db67', name: 'Trilogy Flames', price: '59,99', wix: 'yamat-candle-trilogy-flames', kind: 'senza', tappa: 3,
      line: 'Il ruscello', short: 'Tre candele senza vaso',
      lead: 'Una luce sola, in tre fiamme.',
      body: 'Tre candele di cera di soia, senza vaso, pensate per stare insieme. Petali di rosa dentro la cera, stoppino in stoffa, combustione lenta e pulita. Tre tonalità, e per ciascuna un profumo da scegliere.',
      notes: ['Uva bianca', 'Aloe', 'Melograno'],
      options: [['Colore', ['Panna', 'Rosa antico', 'Verde acqua']], ['Panna', ['Uva bianca', 'Lino', 'Cocco']], ['Verde acqua', ['Aloe', 'Cocco', 'Lino']], ['Rosa antico', ['Melograno', 'Fragola', 'Uva nera']]],
      facts: [['Cera', 'Soia 100% naturale'], ['Dentro la cera', 'Petali di rosa'], ['Stoppino', 'Stoffa'], ['Pezzi', 'Tre']],
      img: 'shop/trilogy.jpg',
      gallery: ['g/trilogy_2.jpg', 'r/s03-A_trilogy_v2.jpg', 'g/trilogy_3.jpg', 'g/trilogy_1.jpg', 'g/trilogy_7.jpg', 'g/trilogy_4.jpg', 'g/trilogy_8.jpg']
    },
    {
      id: 'kitrelax', page: 'kit-relax.html', wid: 'c439c705-4c27-206c-5284-0636c5a89037', name: 'Kit Relax', price: '34,99', wix: 'yamat-kit-relax', kind: 'senza', tappa: 0,
      line: 'Il rituale della sera', short: 'Tre candele di soia',
      lead: 'Un piccolo regalo che non ha bisogno di biglietto.',
      body: 'Tre candele di cera di soia, senza vaso, per il rituale della sera. Un colore solo, da scegliere tra rosa antico, verde acqua e panna, e un accordo di profumo che si ripete in tutte e tre.',
      notes: ['Aloe', 'Cocco', 'Lino'],
      options: [['Colore', ['Rosa antico', 'Verde acqua', 'Panna']], ['Profumo', ['Aloe, cocco, lino', 'Melograno, pesca bianca, uva bianca', 'Melograno, uva nera, fragola']]],
      facts: [['Cera', 'Soia'], ['Pezzi', 'Tre'], ['Colore', 'Uno a scelta'], ['Accordo', 'Uno a scelta']],
      img: 'shop/kitrelax.jpg',
      gallery: ['g/kitrelax_0.jpg', 'r/s03-B_kitrelax_v1.jpg', 'g/kitrelax_3.jpg', 'g/kitrelax_4.jpg', 'g/kitrelax_5.jpg', 'g/kitrelax_6.jpg', 'g/kitrelax_2.jpg']
    },
    {
      id: 'fioritura', page: 'fioritura-eterna.html', wid: '942f6aa8-8b24-4024-a063-0c6fcc7dd37a', name: 'Fioritura Eterna', price: '119,99', wix: 'yamat-bouquet-fioritura-eterna', kind: 'regalo', tappa: 4,
      line: 'Il sottobosco in fiore', short: 'Diciotto fiori di cera',
      lead: 'Un bouquet che non appassisce mai.',
      body: 'Diciotto candele scolpite a mano, rose e margherite in cera di soia pura, raccolte in un abbraccio di organza e legate con nastro, dentro una scatola artigianale firmata Yamat. Ogni fiore è una piccola fiamma in attesa: quando lo accendi, il profumo del bosco si libera nell’aria.',
      notes: ['Il bosco'],
      options: [],
      facts: [['Candele', '18, scolpite a mano'], ['Cera', 'Soia pura al 100%'], ['Stoppino', 'Classico'], ['Confezione', 'Regalo, inclusa']],
      tag: 'Il grande regalo',
      img: 'shop/fioritura.jpg',
      gallery: ['g/fioritura_1.jpg', 'g/fioritura_2.jpg', 'g/fioritura_0.jpg', 'g/fioritura_3.jpg']
    },
    {
      id: 'scrigno', page: 'scrigno-fiorito.html', wid: 'bfd1fb19-d708-4c4d-a4e8-ff20fbd1c998', name: 'Scrigno Fiorito', price: '54,99', wix: 'yamat-kit-scrigno-fiorito', kind: 'regalo', tappa: 4,
      line: 'Il sottobosco in fiore', short: 'Otto candele, ceralacca',
      lead: 'Un piccolo scrigno da aprire con cura.',
      body: 'Otto candele in cera di soia, sette fiori in miniatura e una candela cilindrica, custodite in una scatola crema chiusa da un nastro bordeaux e sigillata a ceralacca, come una lettera d’altri tempi.',
      notes: ['Profumi delicati'],
      options: [],
      facts: [['Candele', '8 artigianali: sette fiori e una cilindrica'], ['Cera', 'Soia pura al 100%'], ['Chiusura', 'Nastro e ceralacca'], ['Confezione', 'Regalo, inclusa']],
      img: 'shop/scrigno.jpg',
      gallery: ['g/scrigno_1.jpg', 'g/scrigno_2.jpg', 'g/scrigno_3.jpg', 'g/scrigno_0.jpg']
    },
    {
      id: 'bloom', page: 'bloom.html', wid: '02c1996a-a8d9-4ab7-b0cf-0407ac8a9af0', name: 'Bloom', price: '13,99', wix: 'bloom-coppia', kind: 'regalo', tappa: 4,
      line: 'Il sottobosco in fiore', short: 'Peonia di cera, singola',
      lead: 'Una peonia di cera che sta tra due dita.',
      body: 'Bloom è la singola della Fioritura: ogni fiore è colato e rifinito a mano, petalo per petalo, in cera di soia pura, e profuma di frutta e agrumi, una scorza d’arancia appena aperta, una pesca matura. Si sceglie una per una, nel colore che preferisci: in coppia su un tavolo, sparse su una mensola, o accanto a un’altra candela Yamat. L’ordine minimo è di 20 €, con la spedizione gratuita in Italia.',
      notes: ['Frutta', 'Agrumi'],
      options: [['Colore', ['Salvia', 'Lilla', 'Pesca', 'Rosa', 'Miele', 'Neve azzurra']]],
      facts: [['Prezzo', '13,99 € a candela'], ['Ordine minimo', '20 €, spedizione gratuita in Italia'], ['Misura', '10 cm di circonferenza, circa 3 cm di diametro'], ['Cera', 'Soia pura al 100%'], ['Fragranza', 'Frutta e agrumi']],
      tag: 'Novità',
      img: 'shop/bloom.jpg',
      gallery: ['r/bloom_villa.jpg', 'g/bloom_0.jpg', 'g/bloom_1.jpg', 'g/bloom_2.jpg', 'g/bloom_3.jpg', 'g/bloom_4.jpg', 'g/bloom_5.jpg']
    }
  ],
  /* famiglie olfattive, ricavate dalle opzioni vere del negozio */
  accords: [
    { name: 'Il bosco', words: 'Resina · muschio · pino', text: 'L’accordo di Kora: l’aria di una baita dopo la neve. E il profumo del bosco che si libera dai fiori di Fioritura Eterna.', in: ['kora', 'fioritura'] },
    { name: 'Il frutteto', words: 'Melograno · pesca rossa · ylang-ylang', text: 'Il frutto maturo e il fiore esotico. Un profumo avvolgente, da sera.', in: ['c01', 'c02d', 'ovale'] },
    { name: 'La pergola', words: 'Pesca bianca · uva bianca · fico', text: 'Frutta chiara e succosa. Nella .02D si aggiunge il fico.', in: ['c01', 'c02d', 'ovale', 'trilogy'] },
    { name: 'La vendemmia', words: 'Mosto d’uva · orchidea · fico', text: 'Dolce e delicato: il mosto caldo e la nota floreale dell’orchidea.', in: ['c01', 'c02d', 'ovale'] },
    { name: 'Il bucato', words: 'Aloe · cocco · lino', text: 'Pulito, morbido, leggero. Nel Kit Relax e nella candela verde acqua di Trilogy.', in: ['kitrelax', 'trilogy'] },
    { name: 'I frutti rossi', words: 'Melograno · uva nera · fragola', text: 'Nel Kit Relax e nella candela rosa antico di Trilogy.', in: ['kitrelax', 'trilogy'] }
  ]
};

/* foto leggere: per ogni JPG del sito ci sono le WebP in v/ a 800, 1600 e (tappe) 2560 px, create da responsive.py.
   Il browser scarica solo la misura che serve allo schermo; il JPG resta come riserva se una WebP manca. */
window.ySet=(s,sizes='100vw')=>{const m=/^(\/?)(t[1-5]|(?:g|r|shop)\/[\w.-]+)\.jpg$/.exec(s||'');if(!m)return '';
  const b=m[1]+'v/'+m[2],ws=/^t\d$/.test(m[2])?[800,1600,2560]:[800,1600];
  return ` srcset="${ws.map(w=>`${b}-${w}.webp ${w}w`).join(', ')}" sizes="${sizes}" decoding="async" onerror="this.onerror=null;this.removeAttribute('srcset')"`};
