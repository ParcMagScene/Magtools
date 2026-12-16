# Migration de la base d'origine (o2switch) vers la copie locale

But : relever le type et le nom de la base du site mag-tools.fr, l'exporter,
puis l'importer dans la copie Laravel de SRV-LOCMAT, sans écrire dans la base
d'origine.

Contexte :
- Site d'origine : `/home/brce4133/magscene-tools` sur o2switch (`109.234.167.171`).
- Base d'origine : MySQL/MariaDB 11.4.14, base `brce4133_magtools`, hôte `localhost`.
  Export phpMyAdmin 5.2.3 récupéré le 15/12/2026 : `brce4133_magtools.sql` (5,8 Mo, 20 tables).
- Copie locale : `/Users/ladmin/magscene-tools-main`, base SQLite
  `database/database.sqlite`, servie sur `https://srv-locmat.local/magtools/`.
- Sauvegardes locales : `/Users/ladmin/magscene-tools-backups/db`.

---

## Étape 1 - Se connecter au cPanel du compte brce4133

Une seule des adresses suivantes suffit :
- `https://brce4133.odns.fr:2083` (adresse technique du compte, avertissement SSL possible)
- `https://mag-tools.fr:2083` (le domaine pointe vers o2switch)
- `https://cpanel.mag-tools.fr` (secours, si le port 2083 est bloqué)
- `https://clients.o2switch.fr` → fiche de l'hébergement → bouton cPanel

Identifiant : `brce4133`. Mot de passe : celui du mail « Bienvenue chez o2switch ».

## Étape 2 - Relever le type et le nom de la base

### 2a. Lire le fichier .env (source de vérité)
1. cPanel → **Fichiers** → **Gestionnaire de fichiers**.
2. Cliquer sur **Paramètres** (en haut à droite) et cocher **Afficher les fichiers cachés**.
3. Aller dans `/home/brce4133/magscene-tools/` et ouvrir `.env` (clic droit → Modifier).
4. Relever uniquement ces lignes :
   - `DB_CONNECTION=` → `mysql` ou `sqlite`
   - `DB_HOST=` → en général `localhost`
   - `DB_DATABASE=` → nom de la base
   - `DB_USERNAME=` → utilisateur
   - `DB_PASSWORD=` → ne pas le copier dans un message
5. Fermer sans enregistrer.

### 2b. Confirmer dans les outils cPanel
- Si `DB_CONNECTION=mysql` : cPanel → **Bases de données** → **Bases de données MySQL**.
  La base apparaît sous la forme `brce4133_<nom>`. Même liste dans phpMyAdmin,
  colonne de gauche.
- Si `DB_CONNECTION=sqlite` : la base est le fichier
  `/home/brce4133/magscene-tools/database/database.sqlite` (vérifier `DB_DATABASE`
  s'il indique un autre chemin).

Résultat relevé : MySQL, base `brce4133_magtools`.

## Étape 3 - Exporter

### Cas A : MySQL
1. cPanel → **Bases de données** → **phpMyAdmin**.
2. Sélectionner la base `brce4133_<nom>` à gauche.
3. Onglet **Exporter**.
4. Méthode **Rapide**, format **SQL**, cocher **Structure et données**.
5. Options : jeu de caractères `utf8mb4`, cocher **Ajouter DROP TABLE / CREATE TABLE**,
   compression **aucune**.
6. **Exporter** : le fichier `.sql` est téléchargé.

Variante SSH (cPanel → **Terminal**, si disponible) :
```
mysqldump -u brce4133_<user> -p --single-transaction --no-tablespaces brce4133_<base> > ~/magtools-prod.sql
```
Le mot de passe est demandé au clavier. Ne pas le mettre dans la commande.

### Cas B : SQLite
1. Gestionnaire de fichiers → `/home/brce4133/magscene-tools/database/`.
2. Télécharger `database.sqlite` (clic droit → Télécharger).
3. Faire une copie avant, pour ne pas travailler sur l'original :
   clic droit → Copier, puis renommer la copie `database.sqlite.export`.

## Étape 4 - Transférer le fichier sur SRV-LOCMAT

Depuis le poste qui a téléchargé le fichier :
```
scp ~/Downloads/brce4133_magtools.sql ladmin@SRV-LOCMAT.local:/Users/ladmin/magscene-tools-main/
```

Vérifier le transfert (taille et empreinte SHA-256 identiques) :
```
ssh ladmin@SRV-LOCMAT.local 'ls -l /Users/ladmin/magscene-tools-main/brce4133_magtools.sql; shasum -a 256 /Users/ladmin/magscene-tools-main/brce4133_magtools.sql'
shasum -a 256 ~/Downloads/brce4133_magtools.sql
```

## Étape 5 - Sauvegarder la base locale avant import

```
ssh ladmin@SRV-LOCMAT.local 'cp -p /Users/ladmin/magscene-tools-main/database/database.sqlite \
  "/Users/ladmin/magscene-tools-backups/db/avant-import-$(date +%Y-%m-%d-%H%M).sqlite"'
```
Fait le 16/12/2026 : `avant-import-2026-12-16-0615.sqlite` (577 536 octets).

## Étape 6 - Importer dans la copie locale

### Cas A : MySQL - méthode réellement utilisée

La conversion directe du dump avec `mysql2sqlite` ne marche pas sur macOS :
le script est écrit pour `gawk`, et l'`awk` de macOS (BSD) laisse passer les
clauses `ALTER TABLE` et `MODIFY` (clés primaires, `AUTOINCREMENT`, index perdus).
La conversion échoue alors à l'import SQLite.

Méthode retenue : garder le schéma SQLite local (issu des migrations), et
rejouer uniquement les `INSERT` du dump. Les 20 tables et toutes leurs colonnes
sont identiques entre le dump et la base locale (vérifié par comparaison des
noms de colonnes).

1. Créer le schéma SQLite neuf à partir de la base locale :
```
cd /Users/ladmin/magscene-tools-main
sqlite3 database/database.sqlite '.schema' | grep -v 'sqlite_sequence' > /tmp/schema.sql
sqlite3 /tmp/new.sqlite < /tmp/schema.sql
```

2. Convertir le dump avec `mysql2sqlite` (le serveur ne sert qu'à produire les
   instructions `INSERT`, le schéma produit n'est pas utilisé) :
```
curl -sL https://raw.githubusercontent.com/dumblob/mysql2sqlite/master/mysql2sqlite -o /tmp/mysql2sqlite
/usr/bin/awk -f /tmp/mysql2sqlite /Users/ladmin/magscene-tools-main/brce4133_magtools.sql > /tmp/magtools-prod.sql
```

3. Rejouer les `INSERT` dans le fichier neuf :
```
python3 - <<'PY'
import re, sqlite3
sql = open('/tmp/magtools-prod.sql').read()
ins = re.findall(r'(?ms)^INSERT INTO .*?;\s*$', sql)
db = sqlite3.connect('/tmp/new.sqlite')
errs = 0
for stmt in ins:
    try:
        db.execute(stmt)
    except Exception as e:
        errs += 1
        print("ERREUR:", e, "|", stmt[:120].replace("\n", " "))
db.commit()
print("INSERT:", len(ins), "erreurs:", errs)
print("integrity:", db.execute("pragma integrity_check").fetchone()[0])
print("foreign_key_check:", len(db.execute("pragma foreign_key_check").fetchall()))
PY
```
Résultat du 16/12/2026 : 127 instructions `INSERT`, 0 erreur, `integrity: ok`,
0 anomalie de clé étrangère.

4. Remplacer la base locale :
```
cd /Users/ladmin/magscene-tools-main
cp -p database/database.sqlite /tmp/database.sqlite.old
cp /tmp/new.sqlite database/database.sqlite
chmod 600 database/database.sqlite
rm -f /tmp/new.sqlite /tmp/magtools-prod.sql
```

5. Finir la préparation :
```
cd /Users/ladmin/magscene-tools-main
/Users/ladmin/.config/herd-lite/bin/php artisan migrate --force
/Users/ladmin/.config/herd-lite/bin/php artisan optimize:clear
/Users/ladmin/.config/herd-lite/bin/php artisan optimize
```
`migrate` a répondu « Nothing to migrate. ».

Notes sur la méthode :
- Le dump MySQL contient les `DROP TABLE` et `CREATE TABLE` : ils sont ignorés.
  Le schéma local fait foi.
- Les colonnes du dump sont nommées explicitement dans chaque `INSERT` : si le
  dump contenait une colonne absente en local, l'erreur s'afficherait sans
  interrompre le reste.
- Les `INSERT` sont exécutés avec les clés étrangères désactivées, puis
  contrôlées par `pragma foreign_key_check`.

### Cas B : SQLite
```
cd /Users/ladmin/magscene-tools-main
cp -p database/database.sqlite /tmp/database.sqlite.old
cp /Users/ladmin/database.sqlite database/database.sqlite
chmod 600 database/database.sqlite
```
Puis `migrate --force`, `optimize:clear`, `optimize`.

## Étape 7 - Vérifier

```
cd /Users/ladmin/magscene-tools-main
sqlite3 database/database.sqlite 'PRAGMA integrity_check;'
sqlite3 database/database.sqlite "SELECT 'prep_lists', count(*) FROM prep_lists
  UNION ALL SELECT 'prep_list_lines', count(*) FROM prep_list_lines
  UNION ALL SELECT 'prep_items', count(*) FROM prep_items
  UNION ALL SELECT 'fixtures', count(*) FROM fixtures
  UNION ALL SELECT 'fixture_files', count(*) FROM fixture_files
  UNION ALL SELECT 'rack_devices', count(*) FROM rack_devices
  UNION ALL SELECT 'dmx_fixtures', count(*) FROM dmx_fixtures
  UNION ALL SELECT 'dmx_fixture_modes', count(*) FROM dmx_fixture_modes;"
```

Résultat attendu (relevé le 16/12/2026) : `ok`, puis
`prep_lists` 8, `prep_list_lines` 117, `prep_items` 1558, `fixtures` 2,
`fixture_files` 7, `rack_devices` 89, `dmx_fixtures` 10470,
`dmx_fixture_modes` 43529. `users` et `prep_families` sont vides, comme dans le dump.

Contrôle HTTP :
```
curl -sk --resolve srv-locmat.local:443:127.0.0.1 -o /dev/null -w "%{http_code}\n" https://srv-locmat.local/magtools/listes
```
Réponse 200. Dans le navigateur, `https://srv-locmat.local/magtools/listes` doit
afficher « Toutes · 8 » et les 8 listes : Concert Magique - RDG, Câblage Son Magie,
Magie, Meurice et Lieb, QUARTO UNIEUX - PANIQUE AU MINISTERE,
Diamant noir RDG Light, RDG Diamant noir, Lion, LeRoiEstDeRetour_COULISSE.

Les heures affichées ont une heure d'écart avec mag-tools.fr : fuseau horaire local.

## Étape 8 - Revenir en arrière si besoin

```
cd /Users/ladmin/magscene-tools-main
cp -p /Users/ladmin/magscene-tools-backups/db/avant-import-2026-12-16-0615.sqlite database/database.sqlite
/Users/ladmin/.config/herd-lite/bin/php artisan optimize:clear
```

## Précautions

- Ne jamais modifier la base d'origine. Export uniquement, aucune écriture.
- Ne pas laisser le `.env` de production dans la copie locale.
- Le fichier `.sql` contient les données des clients : le supprimer après import.
  Supprimé le 16/12/2026 : `rm /Users/ladmin/magscene-tools-main/brce4133_magtools.sql`.
- La copie locale garde `APP_URL=https://srv-locmat.local/magtools` : ne pas la
  changer pendant l'import.
- Les codes d'accès admin et maître restent ceux du `.env` local.
