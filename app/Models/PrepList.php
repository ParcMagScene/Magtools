<?php

namespace App\Models;

use Database\Factories\PrepListFactory;
use Illuminate\Contracts\Session\Session;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PrepList extends Model
{
    /** @use HasFactory<PrepListFactory> */
    use HasFactory;

    /** Champs d'en-tête modifiables depuis l'éditeur. */
    public const HEADER_FIELDS = ['name', 'dates', 'venue', 'prepared_by', 'comment', 'prep_folder_id'];

    /** Listes déverrouillées dans la session (code de la liste saisi). */
    public const SESSION_UNLOCKED = 'prep_lists.unlocked';

    /** Code maître saisi : toutes les listes sont ouvertes pour cette session. */
    public const SESSION_MASTER = 'prep_lists.master';

    protected $fillable = self::HEADER_FIELDS;

    protected $hidden = ['access_code'];

    protected function casts(): array
    {
        return [
            'revision' => 'integer',
            'access_code' => 'hashed',
        ];
    }

    /** Une liste créée avant les codes n'en a pas : elle reste ouverte à tous. */
    public function isProtected(): bool
    {
        return $this->access_code !== null;
    }

    public function isUnlockedIn(Session $session): bool
    {
        return ! $this->isProtected()
            || $session->get(self::SESSION_MASTER) === true
            || $session->get('admin_authenticated') === true
            || in_array($this->id, $session->get(self::SESSION_UNLOCKED, []), true);
    }

    public function unlockIn(Session $session): void
    {
        if (! in_array($this->id, $session->get(self::SESSION_UNLOCKED, []), true)) {
            $session->push(self::SESSION_UNLOCKED, $this->id);
        }
    }

    /**
     * @return BelongsTo<PrepFolder, $this>
     */
    public function folder(): BelongsTo
    {
        return $this->belongsTo(PrepFolder::class, 'prep_folder_id');
    }

    /**
     * @return HasMany<PrepListLine, $this>
     */
    public function lines(): HasMany
    {
        return $this->hasMany(PrepListLine::class)->orderBy('id');
    }

    /**
     * @return HasMany<PrepListGel, $this>
     */
    public function gels(): HasMany
    {
        return $this->hasMany(PrepListGel::class)->orderBy('id');
    }

    /**
     * Signale un changement aux autres postes : leur prochaine synchronisation recharge la liste.
     */
    public function bumpRevision(): void
    {
        $this->increment('revision');
    }

    /**
     * @return array<string, mixed>
     */
    public function headerArray(): array
    {
        return $this->only(self::HEADER_FIELDS);
    }

    /**
     * État complet envoyé à l'éditeur (ouverture et synchronisation).
     *
     * @return array{revision: int, header: array<string, mixed>, lines: list<array<string, mixed>>, gels: list<array<string, mixed>>}
     */
    public function editorState(): array
    {
        return [
            'revision' => $this->revision,
            'header' => $this->headerArray(),
            'lines' => $this->lines()->with('item')->get()->map->toEditorArray()->values()->all(),
            'gels' => $this->gels()->with('format')->get()->map->toEditorArray()->values()->all(),
        ];
    }
}
