<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Role extends Model
{
    protected $primaryKey = 'role_id';

    protected $fillable = ['code', 'name'];

    public function staff(): HasMany
    {
        return $this->hasMany(Staff::class, 'role_id', 'role_id');
    }
}