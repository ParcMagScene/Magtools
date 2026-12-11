// Rack Builder — modèles de racks prêts à l'emploi (point de départ, tout reste modifiable).
// Les appareils sont retrouvés dans la bibliothèque par marque + modèle ; ceux qui
// n'existent plus (supprimés depuis l'admin) sont simplement ignorés.
import { findFreeSlot } from './logic.js';
import { createRack, generateId } from './project.js';

export const TEMPLATES = [
    {
        id: 'hf-shure',
        name: 'Rack HF Shure 8 canaux',
        rackUnits: 6,
        items: [
            ['Shure', 'UA844+SWB'],
            ['Shure', 'ULXD4Q', 'HF 1-4'],
            ['Shure', 'ULXD4Q', 'HF 5-8'],
            ['Générique', 'Distribution 16 A'],
            ['Générique', 'Tiroir 2U'],
        ],
    },
    {
        id: 'hf-sennheiser',
        name: 'Rack HF Sennheiser 8 canaux',
        rackUnits: 6,
        items: [
            ['Sennheiser', 'ASA 214'],
            ['Sennheiser', 'EW-DX EM 4 Dante', 'HF 1-4'],
            ['Sennheiser', 'EW-DX EM 4 Dante', 'HF 5-8'],
            ['Générique', 'Switch 1 Gb/s (Giga)'],
            ['Générique', 'Distribution 16 A'],
            ['Générique', 'Obturateur 1U'],
        ],
    },
    {
        id: 'ears-psm1000',
        name: 'Rack ears PSM1000 6 mixes',
        rackUnits: 6,
        items: [
            ['Shure', 'PA821B'],
            ['Shure', 'P10T', 'Ears 1-2'],
            ['Shure', 'P10T', 'Ears 3-4'],
            ['Shure', 'P10T', 'Ears 5-6'],
            ['Générique', 'Distribution 16 A'],
            ['Générique', 'Obturateur 1U'],
        ],
    },
    {
        id: 'amp-l-acoustics',
        name: 'Rack ampli L-Acoustics',
        rackUnits: 8,
        items: [
            ['Générique', 'Distribution 16 A'],
            ['L-Acoustics', 'LA12X', 'Main L'],
            ['L-Acoustics', 'LA12X', 'Main R'],
            ['L-Acoustics', 'LA12X', 'Subs'],
            ['Générique', 'Ventilation'],
        ],
    },
    {
        id: 'stagebox-yamaha',
        name: 'Rack stagebox Yamaha Rio',
        rackUnits: 8,
        items: [
            ['Yamaha', 'Rio3224-D3'],
            ['Générique', 'Switch 1 Gb/s (Giga)'],
            ['Générique', 'Distribution 16 A'],
            ['Générique', 'Obturateur 1U'],
        ],
    },
    {
        id: 'effects',
        name: 'Rack effets',
        rackUnits: 6,
        items: [
            ['Yamaha', 'SPX2000', 'FX 1'],
            ['Lexicon', 'PCM96', 'Reverb'],
            ['TC Electronic', 'M3000', 'Reverb 2'],
            ['TC Electronic', 'D-Two', 'Delay'],
            ['Générique', 'Distribution 16 A'],
            ['Générique', 'Obturateur 1U'],
        ],
    },
    {
        id: 'inserts',
        name: 'Rack inserts',
        rackUnits: 8,
        items: [
            ['Générique', 'Patch XLR'],
            ['dbx', '160A', 'Basse'],
            ['dbx', '166xs', 'Grosse caisse / caisse claire'],
            ['Drawmer', 'DL241', 'Voix'],
            ['Klark Teknik', 'DN360', 'Façade'],
            ['Générique', 'Distribution 16 A'],
            ['Générique', 'Obturateur 1U'],
        ],
    },
    {
        id: 'lighting',
        name: 'Rack lumière',
        rackUnits: 8,
        items: [
            ['MA Lighting', 'grandMA3 processing unit L'],
            ['Luminex', 'LumiNode 12'],
            ['Générique', 'Switch 1 Gb/s (Giga)'],
            ['Générique', 'Splitter DMX 8 voies'],
            ['Générique', 'Distribution 16 A'],
            ['Générique', 'Tiroir 2U'],
        ],
    },
    {
        id: 'stagebox',
        name: 'Rack stagebox plateau',
        rackUnits: 8,
        items: [
            ['Générique', 'Patch XLR'],
            ['Midas', 'DL32'],
            ['Générique', 'Switch 1 Gb/s (Giga)'],
            ['Générique', 'Distribution 16 A'],
            ['Générique', 'Tiroir 2U'],
        ],
    },
];

/** Crée un rack rempli de haut en bas à partir d'un modèle. */
export function buildRackFromTemplate(template, devices) {
    const rack = createRack(template.name, template.rackUnits);

    template.items.forEach(([brand, model, label = '']) => {
        const device = devices.find((candidate) => candidate.brand === brand && candidate.model === model);
        const slot = device ? findFreeSlot(rack.rackUnits, rack.items, device) : null;

        if (slot) {
            rack.items.push({
                uid: generateId('item'),
                device: { ...device },
                u: slot.u,
                side: device.halfWidth ? slot.side : null,
                mount: 'front',
                label,
                powerLine: null,
                rf: [],
            });
        }
    });

    return rack;
}
