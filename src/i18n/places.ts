import type { Theme } from '../engine/types';
type S = [string, string, string, string]; // en, pt, es, it
export const PLACES: Record<Theme, Record<string, { name: S; doors: [S, S, S] }>> = {
  road: {
    s0: { name: ['The razed village', 'A aldeia arrasada', 'La aldea arrasada', 'Il villaggio distrutto'], doors: [['Chapel', 'Capela', 'Capilla', 'Cappella'], ['Barn', 'Celeiro', 'Granero', 'Fienile'], ['Tavern', 'Taberna', 'Taberna', 'Taverna']] },
    a1: { name: ['The burned mill', 'O moinho queimado', 'El molino quemado', 'Il mulino bruciato'], doors: [['Millstone', 'Mó', 'Muela', 'Macina'], ['Cellar', 'Cave', 'Sótano', 'Cantina'], ['Loft', 'Sótão', 'Altillo', 'Soffitta']] },
    b1: { name: ['The old cemetery', 'O cemitério velho', 'El viejo cementerio', 'Il vecchio cimitero'], doors: [['Crypt', 'Cripta', 'Cripta', 'Cripta'], ['Shed', 'Barracão', 'Cobertizo', 'Capanno'], ['Tomb', 'Túmulo', 'Tumba', 'Tomba']] },
    a2: { name: ['The bandit camp', 'O acampamento dos bandidos', 'El campamento bandido', 'Il campo dei banditi'], doors: [['Big tent', 'Tenda grande', 'Tienda grande', 'Tenda grande'], ['Store', 'Armazém', 'Almacén', 'Magazzino'], ['Cages', 'Jaulas', 'Jaulas', 'Gabbie']] },
    b2: { name: ['The smoky ravine', 'A ravina fumarenta', 'El barranco humeante', 'La gola fumante'], doors: [['Cave', 'Gruta', 'Cueva', 'Grotta'], ['Bridge', 'Ponte', 'Puente', 'Ponte'], ['Tunnel', 'Túnel', 'Túnel', 'Galleria']] },
    s3: { name: ['The mountain gate', 'O portão da montanha', 'La puerta de la montaña', 'La porta della montagna'], doors: [['Guardroom', 'Casa da guarda', 'Garita', 'Corpo di guardia'], ['Stables', 'Estábulo', 'Establo', 'Stalle'], ['Drain', 'Esgoto', 'Desagüe', 'Scolo']] },
  },
  halls: {
    s0: { name: ['The great stair', 'A grande escadaria', 'La gran escalera', 'La grande scalinata'], doors: [['Hall of kings', 'Sala dos reis', 'Sala de reyes', 'Sala dei re'], ['Kitchens', 'Cozinhas', 'Cocinas', 'Cucine'], ['Archive', 'Arquivo', 'Archivo', 'Archivio']] },
    a1: { name: ['The deep mine', 'A mina funda', 'La mina honda', 'La miniera profonda'], doors: [['Shaft', 'Poço', 'Pozo', 'Pozzo'], ['Cart track', 'Carris', 'Raíles', 'Binari'], ['Gem vein', 'Filão', 'Filón', 'Filone']] },
    b1: { name: ['The smelter', 'A fundição', 'La fundición', 'La fonderia'], doors: [['Furnace', 'Fornalha', 'Horno', 'Fornace'], ['Coal store', 'Carvoeira', 'Carbonera', 'Carbonaia'], ['Bellows', 'Foles', 'Fuelles', 'Mantici']] },
    a2: { name: ['The flooded level', 'O piso inundado', 'El nivel inundado', 'Il livello allagato'], doors: [['Pump room', 'Sala da bomba', 'Sala de bombas', 'Sala pompe'], ['Sluice', 'Comporta', 'Esclusa', 'Chiusa'], ['Dry well', 'Poço seco', 'Pozo seco', 'Pozzo secco']] },
    b2: { name: ['The armoury', 'O arsenal', 'La armería', 'L’armeria'], doors: [['Shield rack', 'Escudos', 'Escudos', 'Scudi'], ['Strongroom', 'Casa-forte', 'Cámara fuerte', 'Camera blindata'], ['Workshop', 'Oficina', 'Taller', 'Officina']] },
    s3: { name: ['The master forge', 'A forja-mestra', 'La forja maestra', 'La forgia maestra'], doors: [['Anvil hall', 'Sala da bigorna', 'Sala del yunque', 'Sala dell’incudine'], ['Vault', 'Cofre', 'Bóveda', 'Caveau'], ['Chimney', 'Chaminé', 'Chimenea', 'Camino']] },
  },
  lair: {
    s0: { name: ['The bone tunnel', 'O túnel de ossos', 'El túnel de huesos', 'Il tunnel di ossa'], doors: [['Rib arch', 'Arco de costelas', 'Arco de costillas', 'Arco di costole'], ['Skull', 'Caveira', 'Calavera', 'Teschio'], ['Fissure', 'Fenda', 'Grieta', 'Fenditura']] },
    a1: { name: ['The nursery', 'O ninho', 'El nido', 'Il nido'], doors: [['Eggs', 'Ovos', 'Huevos', 'Uova'], ['Warm pit', 'Fosso quente', 'Foso cálido', 'Fossa calda'], ['Shells', 'Cascas', 'Cáscaras', 'Gusci']] },
    b1: { name: ['The charred larder', 'A despensa queimada', 'La despensa quemada', 'La dispensa bruciata'], doors: [['Hooks', 'Ganchos', 'Ganchos', 'Ganci'], ['Ash heap', 'Monte de cinza', 'Montón de ceniza', 'Mucchio di cenere'], ['Gnawed door', 'Porta roída', 'Puerta roída', 'Porta rosicchiata']] },
    a2: { name: ['The hall of trophies', 'A sala dos troféus', 'La sala de trofeos', 'La sala dei trofei'], doors: [['Banners', 'Estandartes', 'Estandartes', 'Stendardi'], ['Helmets', 'Elmos', 'Yelmos', 'Elmi'], ['Thrones', 'Tronos', 'Tronos', 'Troni']] },
    b2: { name: ['The breathing cave', 'A gruta que respira', 'La cueva que respira', 'La grotta che respira'], doors: [['Inhale', 'Inspira', 'Inhala', 'Inspira'], ['Exhale', 'Expira', 'Exhala', 'Espira'], ['Hush', 'Sossego', 'Calma', 'Silenzio']] },
    s3: { name: ['The edge of the hoard', 'A beira do tesouro', 'El borde del tesoro', 'Il bordo del tesoro'], doors: [['Gold stair', 'Escada de ouro', 'Escalera de oro', 'Scala d’oro'], ['Mirror', 'Espelho', 'Espejo', 'Specchio'], ['Black gap', 'Vão negro', 'Hueco negro', 'Varco nero']] },
  },
};
