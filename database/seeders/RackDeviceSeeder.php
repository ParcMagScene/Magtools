<?php

namespace Database\Seeders;

use App\Enums\RackDeviceCategory;
use App\Models\RackDevice;
use Illuminate\Database\Seeder;

class RackDeviceSeeder extends Seeder
{
    /**
     * Bibliothèque de départ du Rack Builder. Rejouable sans doublon (clé marque + modèle) et sans
     * écraser les modifications faites depuis l'admin : seuls les appareils manquants sont créés.
     * Poids, profondeur et consommation sont à compléter depuis l'admin.
     */
    public function run(): void
    {
        $this->applyRenames();

        foreach ($this->devices() as [$category, $brand, $model, $description, $rackUnits, $halfWidth, $channels]) {
            RackDevice::firstOrCreate(
                ['brand' => $brand, 'model' => $model],
                [
                    'category' => $category,
                    'description' => $description,
                    'rack_units' => $rackUnits,
                    'half_width' => $halfWidth,
                    'channels' => $channels,
                    'color' => $category->defaultColor(),
                ],
            );
        }
    }

    /**
     * Évolutions de la bibliothèque de départ appliquées aux bases existantes
     * (l'id est conservé : les racks déjà enregistrés retrouvent l'appareil).
     */
    private function applyRenames(): void
    {
        $legacySwitch = RackDevice::where('brand', 'Générique')->where('model', 'Switch réseau')->first();
        $gigabitExists = RackDevice::where('brand', 'Générique')->where('model', 'Switch 1 Gb/s (Giga)')->exists();

        if ($legacySwitch && ! $gigabitExists) {
            $legacySwitch->update(['model' => 'Switch 1 Gb/s (Giga)', 'description' => 'Switch Ethernet Gigabit']);
        }

        RackDevice::where('brand', 'dbx')->where('model', '266xs')
            ->where('category', RackDeviceCategory::Processing)
            ->update(['category' => RackDeviceCategory::Inserts]);
    }

    /**
     * Colonnes : catégorie, marque, modèle, description, hauteur (U), demi-largeur, canaux.
     *
     * @return list<array{0: RackDeviceCategory, 1: string, 2: string, 3: string, 4: int, 5: bool, 6: ?int}>
     */
    private function devices(): array
    {
        $wireless = RackDeviceCategory::Wireless;
        $iem = RackDeviceCategory::InEarMonitor;
        $antenna = RackDeviceCategory::Antenna;
        $stagebox = RackDeviceCategory::Stagebox;
        $processing = RackDeviceCategory::Processing;
        $effects = RackDeviceCategory::Effects;
        $inserts = RackDeviceCategory::Inserts;
        $lighting = RackDeviceCategory::Lighting;
        $amplifier = RackDeviceCategory::Amplifier;
        $network = RackDeviceCategory::Network;
        $power = RackDeviceCategory::Power;
        $charger = RackDeviceCategory::Charger;
        $accessory = RackDeviceCategory::Accessory;

        return [
            [$wireless, 'Shure', 'ULXD4', 'Récepteur numérique 1 canal', 1, true, 1],
            [$wireless, 'Shure', 'ULXD4D', 'Récepteur numérique 2 canaux', 1, false, 2],
            [$wireless, 'Shure', 'ULXD4Q', 'Récepteur numérique 4 canaux', 1, false, 4],
            [$wireless, 'Shure', 'AD4D', 'Récepteur Axient Digital 2 canaux', 1, false, 2],
            [$wireless, 'Shure', 'AD4Q', 'Récepteur Axient Digital 4 canaux', 1, false, 4],
            [$wireless, 'Shure', 'SLXD4', 'Récepteur numérique 1 canal', 1, true, 1],
            [$wireless, 'Shure', 'SLXD4D', 'Récepteur numérique 2 canaux', 1, false, 2],
            [$wireless, 'Shure', 'QLXD4', 'Récepteur numérique 1 canal', 1, true, 1],
            [$wireless, 'Shure', 'GLXD4R+', 'Récepteur numérique 2,4 / 5,8 GHz', 1, true, 1],
            [$wireless, 'Shure', 'BLX4R', 'Récepteur analogique 1 canal', 1, true, 1],
            [$wireless, 'Sennheiser', 'EW-DX EM 2', 'Récepteur numérique 2 canaux', 1, false, 2],
            [$wireless, 'Sennheiser', 'EW-DX EM 2 Dante', 'Récepteur numérique 2 canaux Dante', 1, false, 2],
            [$wireless, 'Sennheiser', 'EW-DX EM 4 Dante', 'Récepteur numérique 4 canaux Dante', 1, false, 4],
            [$wireless, 'Sennheiser', 'EW-D EM', 'Récepteur numérique 1 canal', 1, true, 1],
            [$wireless, 'Sennheiser', 'EM 6000', 'Récepteur numérique 2 canaux', 1, false, 2],
            [$wireless, 'Sennheiser', 'EM 6000 Dante', 'Récepteur numérique 2 canaux Dante', 1, false, 2],
            [$wireless, 'Sennheiser', 'Spectera Base Station', 'Station de base 32 in / 32 out', 1, false, 2],
            [$wireless, 'Wisycom', 'MRK980', 'Récepteur 2 canaux Dante', 1, false, 2],
            [$wireless, 'Lectrosonics', 'DSQD', 'Récepteur numérique 4 canaux', 1, true, 4],
            [$wireless, 'Lectrosonics', 'Venue 2', 'Récepteur modulaire 6 canaux', 1, false, 6],
            [$wireless, 'Audio-Technica', 'ATW-R5220', 'Récepteur 5000 Series 2 canaux', 1, false, 2],
            [$wireless, 'Audio-Technica', 'ATW-R3210', 'Récepteur 3000 Series 1 canal', 1, true, 1],

            [$iem, 'Shure', 'ADTQ', 'Émetteur Axient Digital PSM 4 canaux', 1, false, 4],
            [$iem, 'Shure', 'P10T', 'Émetteur PSM1000 2 canaux', 1, false, 2],
            [$iem, 'Shure', 'P9T', 'Émetteur PSM900', 1, true, 1],
            [$iem, 'Shure', 'P3T', 'Émetteur PSM300', 1, true, 1],
            [$iem, 'Sennheiser', 'SR IEM G4', 'Émetteur ew IEM G4', 1, true, 1],
            [$iem, 'Sennheiser', 'SR 2050 IEM', 'Émetteur 2 canaux', 1, false, 2],

            [$antenna, 'Shure', 'UA844+SWB', 'Distributeur d\'antenne 5 voies', 1, false, null],
            [$antenna, 'Shure', 'UA845UWB', 'Distributeur d\'antenne réseau', 1, false, null],
            [$antenna, 'Shure', 'PA821B', 'Combineur d\'antenne PSM 8 voies', 1, false, null],
            [$antenna, 'Shure', 'AXT600', 'Spectrum Manager Axient', 1, false, null],
            [$antenna, 'Shure', 'AD600', 'Spectrum Manager Axient Digital', 1, false, null],
            [$antenna, 'Sennheiser', 'ASA 214', 'Splitter d\'antenne actif', 1, false, null],
            [$antenna, 'Sennheiser', 'EW-D ASA', 'Splitter d\'antenne EW-D', 1, false, null],
            [$antenna, 'Sennheiser', 'AC 3200-II', 'Combineur d\'antenne actif', 1, false, null],
            [$antenna, 'Sennheiser', 'AC 3000', 'Combineur d\'antenne actif 8 voies (ears)', 1, false, null],

            [$charger, 'Sennheiser', 'L 6000', 'Chargeur modulaire 19"', 1, false, 4],

            [$stagebox, 'Midas', 'DL16', 'Stagebox 16 in / 8 out', 3, false, null],
            [$stagebox, 'Midas', 'DL32', 'Stagebox 32 in / 16 out', 3, false, null],
            [$stagebox, 'Behringer', 'X32 Rack', 'Console numérique rackable', 3, false, null],
            [$stagebox, 'Yamaha', 'Rio3224-D3', 'Stagebox Dante 32 in / 16 out', 5, false, null],
            [$stagebox, 'Yamaha', 'Rio1608-D3', 'Stagebox Dante 16 in / 8 out', 3, false, null],
            [$stagebox, 'Yamaha', 'Rio3224-D2', 'Stagebox Dante 32 in / 16 out', 5, false, null],
            [$stagebox, 'Yamaha', 'Rio1608-D2', 'Stagebox Dante 16 in / 8 out', 3, false, null],
            [$stagebox, 'Yamaha', 'Tio1608-D2', 'Stagebox Dante 16 in / 8 out (TF)', 2, false, null],
            [$stagebox, 'Yamaha', 'Ri8-D', 'Boîtier Dante 8 entrées', 1, false, null],
            [$stagebox, 'Yamaha', 'Ro8-D', 'Boîtier Dante 8 sorties', 1, false, null],

            [$processing, 'dbx', 'DriveRack PA2', 'Processeur de diffusion', 1, false, null],
            [$processing, 'Lake', 'LM 44', 'Processeur de diffusion', 1, false, null],
            [$processing, 'XTA', 'DP448', 'Processeur de diffusion 4 in / 8 out', 1, false, null],

            [$effects, 'Yamaha', 'SPX2000', 'Multi-effets', 1, false, null],
            [$effects, 'Lexicon', 'PCM96', 'Réverbération / effets', 1, false, null],
            [$effects, 'TC Electronic', 'M3000', 'Réverbération', 1, false, null],
            [$effects, 'TC Electronic', 'D-Two', 'Delay multi-tap', 1, false, null],
            [$effects, 'Eventide', 'H9000', 'Multi-effets', 1, false, null],

            [$inserts, 'dbx', '160A', 'Compresseur 1 canal', 1, false, 1],
            [$inserts, 'dbx', '166xs', 'Compresseur / gate 2 canaux', 1, false, 2],
            [$inserts, 'dbx', '266xs', 'Compresseur / gate 2 canaux', 1, false, 2],
            [$inserts, 'Drawmer', 'DL241', 'Compresseur 2 canaux', 1, false, 2],
            [$inserts, 'BSS', 'DPR-901 II', 'Égaliseur dynamique 2 canaux', 1, false, 2],
            [$inserts, 'Klark Teknik', 'DN360', 'Égaliseur graphique 2 x 31 bandes', 2, false, 2],
            [$inserts, 'Avalon', 'VT-737sp', 'Préampli / compresseur / EQ à lampes', 2, false, 1],

            [$amplifier, 'Powersoft', 'X8', 'Amplificateur 8 canaux', 1, false, 8],
            [$amplifier, 'Powersoft', 'X4L', 'Amplificateur 4 canaux', 1, false, 4],
            [$amplifier, 'L-Acoustics', 'LA4X', 'Contrôleur amplifié 4 canaux', 1, false, 4],
            [$amplifier, 'L-Acoustics', 'LA12X', 'Contrôleur amplifié 4 canaux', 2, false, 4],
            [$amplifier, 'd&b audiotechnik', 'D20', 'Amplificateur 4 canaux', 2, false, 4],
            [$amplifier, 'd&b audiotechnik', 'D80', 'Amplificateur 4 canaux', 2, false, 4],
            [$amplifier, 'Lab.gruppen', 'PLM 20K44', 'Amplificateur 4 canaux', 2, false, 4],
            [$amplifier, 'Crown', 'XTi 4002', 'Amplificateur 2 canaux', 2, false, 2],

            [$network, 'Générique', 'Switch 100 Mb/s (Mega)', 'Switch Ethernet Fast Ethernet', 1, false, null],
            [$network, 'Générique', 'Switch 1 Gb/s (Giga)', 'Switch Ethernet Gigabit', 1, false, null],
            [$network, 'Générique', 'Patch etherCON', 'Panneau de brassage etherCON', 1, false, null],

            [$power, 'Générique', 'Distribution 16 A', 'Distribution électrique 1U', 1, false, null],
            [$power, 'Furman', 'M-8x2', 'Conditionneur secteur 8 prises', 1, false, null],
            [$power, 'Générique', 'Distribution 32 A tri', 'Distribution électrique triphasée', 2, false, null],

            [$lighting, 'MA Lighting', 'grandMA3 processing unit M', 'Processeur de paramètres', 2, false, null],
            [$lighting, 'MA Lighting', 'grandMA3 processing unit L', 'Processeur de paramètres', 2, false, null],
            [$lighting, 'MA Lighting', 'grandMA3 processing unit XL', 'Processeur de paramètres', 2, false, null],
            [$lighting, 'Luminex', 'LumiNode 12', 'Node DMX / Art-Net / sACN 12 ports', 1, false, 12],
            [$lighting, 'Générique', 'Splitter DMX 8 voies', 'Splitter / booster DMX', 1, false, 8],
            [$lighting, 'Générique', 'Node Art-Net / sACN 8 univers', 'Node Ethernet vers DMX', 1, false, 8],

            [$accessory, 'Générique', 'Patch XLR', 'Panneau de brassage XLR', 1, false, null],
            [$accessory, 'Générique', 'Tiroir 2U', 'Tiroir de rangement', 2, false, null],
            [$accessory, 'Générique', 'Tiroir 3U', 'Tiroir de rangement', 3, false, null],
            [$accessory, 'Générique', 'Tablette', 'Tablette fixe', 1, false, null],
            [$accessory, 'Générique', 'Ventilation', 'Panneau de ventilation', 1, false, null],
            [$accessory, 'Générique', 'Obturateur 1U', 'Panneau plein', 1, false, null],
            [$accessory, 'Générique', 'Obturateur 2U', 'Panneau plein', 2, false, null],
        ];
    }
}
