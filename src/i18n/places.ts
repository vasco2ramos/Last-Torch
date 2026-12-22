import type { Theme } from '../engine/types';
type S = [string, string, string]; // en, pt, es
export const PLACES: Record<Theme, Record<string, { name: S; doors: [S, S, S] }>> = {
  road: {
    s0: { name: ['The razed village', 'A aldeia arrasada', 'La aldea arrasada'], doors: [['Chapel', 'Capela', 'Capilla'], ['Barn', 'Celeiro', 'Granero'], ['Tavern', 'Taberna', 'Taberna']] },
    a1: { name: ['The burned mill', 'O moinho queimado', 'El molino quemado'], doors: [['Millstone', 'Mó', 'Muela'], ['Cellar', 'Cave', 'Sótano'], ['Loft', 'Sótão', 'Altillo']] },
    b1: { name: ['The old cemetery', 'O cemitério velho', 'El viejo cementerio'], doors: [['Crypt', 'Cripta', 'Cripta'], ['Shed', 'Barracão', 'Cobertizo'], ['Tomb', 'Túmulo', 'Tumba']] },
    a2: { name: ['The bandit camp', 'O acampamento dos bandidos', 'El campamento bandido'], doors: [['Big tent', 'Tenda grande', 'Tienda grande'], ['Store', 'Armazém', 'Almacén'], ['Cages', 'Jaulas', 'Jaulas']] },
    b2: { name: ['The smoky ravine', 'A ravina fumarenta', 'El barranco humeante'], doors: [['Cave', 'Gruta', 'Cueva'], ['Bridge', 'Ponte', 'Puente'], ['Tunnel', 'Túnel', 'Túnel']] },
    s3: { name: ['The mountain gate', 'O portão da montanha', 'La puerta de la montaña'], doors: [['Guardroom', 'Casa da guarda', 'Garita'], ['Stables', 'Estábulo', 'Establo'], ['Drain', 'Esgoto', 'Desagüe']] },
  },
  halls: {
    s0: { name: ['The great stair', 'A grande escadaria', 'La gran escalera'], doors: [['Hall of kings', 'Sala dos reis', 'Sala de reyes'], ['Kitchens', 'Cozinhas', 'Cocinas'], ['Archive', 'Arquivo', 'Archivo']] },
    a1: { name: ['The deep mine', 'A mina funda', 'La mina honda'], doors: [['Shaft', 'Poço', 'Pozo'], ['Cart track', 'Carris', 'Raíles'], ['Gem vein', 'Filão', 'Filón']] },
    b1: { name: ['The smelter', 'A fundição', 'La fundición'], doors: [['Furnace', 'Fornalha', 'Horno'], ['Coal store', 'Carvoeira', 'Carbonera'], ['Bellows', 'Foles', 'Fuelles']] },
    a2: { name: ['The flooded level', 'O piso inundado', 'El nivel inundado'], doors: [['Pump room', 'Sala da bomba', 'Sala de bombas'], ['Sluice', 'Comporta', 'Esclusa'], ['Dry well', 'Poço seco', 'Pozo seco']] },
    b2: { name: ['The armoury', 'O arsenal', 'La armería'], doors: [['Shield rack', 'Escudos', 'Escudos'], ['Strongroom', 'Casa-forte', 'Cámara fuerte'], ['Workshop', 'Oficina', 'Taller']] },
    s3: { name: ['The master forge', 'A forja-mestra', 'La forja maestra'], doors: [['Anvil hall', 'Sala da bigorna', 'Sala del yunque'], ['Vault', 'Cofre', 'Bóveda'], ['Chimney', 'Chaminé', 'Chimenea']] },
  },
  lair: {
    s0: { name: ['The bone tunnel', 'O túnel de ossos', 'El túnel de huesos'], doors: [['Rib arch', 'Arco de costelas', 'Arco de costillas'], ['Skull', 'Caveira', 'Calavera'], ['Fissure', 'Fenda', 'Grieta']] },
    a1: { name: ['The nursery', 'O ninho', 'El nido'], doors: [['Eggs', 'Ovos', 'Huevos'], ['Warm pit', 'Fosso quente', 'Foso cálido'], ['Shells', 'Cascas', 'Cáscaras']] },
    b1: { name: ['The charred larder', 'A despensa queimada', 'La despensa quemada'], doors: [['Hooks', 'Ganchos', 'Ganchos'], ['Ash heap', 'Monte de cinza', 'Montón de ceniza'], ['Gnawed door', 'Porta roída', 'Puerta roída']] },
    a2: { name: ['The hall of trophies', 'A sala dos troféus', 'La sala de trofeos'], doors: [['Banners', 'Estandartes', 'Estandartes'], ['Helmets', 'Elmos', 'Yelmos'], ['Thrones', 'Tronos', 'Tronos']] },
    b2: { name: ['The breathing cave', 'A gruta que respira', 'La cueva que respira'], doors: [['Inhale', 'Inspira', 'Inhala'], ['Exhale', 'Expira', 'Exhala'], ['Hush', 'Sossego', 'Calma']] },
    s3: { name: ['The edge of the hoard', 'A beira do tesouro', 'El borde del tesoro'], doors: [['Gold stair', 'Escada de ouro', 'Escalera de oro'], ['Mirror', 'Espelho', 'Espejo'], ['Black gap', 'Vão negro', 'Hueco negro']] },
  },
};
