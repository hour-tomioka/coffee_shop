<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\MenuItem;
use App\Models\Staff;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\MenuSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MenuTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([DatabaseSeeder::class, MenuSeeder::class]);
    }

    // ---- Reading the menu ----

    public function test_guests_cannot_read_the_menu(): void
    {
        $this->getJson('/api/categories')->assertUnauthorized();
        $this->getJson('/api/menu-items')->assertUnauthorized();
    }

    public function test_cashier_can_read_categories_in_display_order(): void
    {
        $this->actingAsStaff('cashier@coffee.test');

        $this->getJson('/api/categories')
            ->assertOk()
            ->assertJsonCount(3)
            ->assertJsonPath('0.name', 'Coffee')
            ->assertJsonPath('1.name', 'Tea')
            ->assertJsonPath('2.name', 'Bakery');
    }

    public function test_cashier_can_read_menu_items_sorted_by_name(): void
    {
        $this->actingAsStaff('cashier@coffee.test');

        $this->getJson('/api/menu-items')
            ->assertOk()
            ->assertJsonCount(6)
            ->assertJsonPath('0.name', 'Americano')
            ->assertJsonPath('0.base_price', '2.00')
            ->assertJsonPath('0.is_available', true);
    }

    public function test_inactive_staff_with_a_token_is_blocked(): void
    {
        $staff = $this->actingAsStaff('cashier@coffee.test');
        $staff->update(['is_active' => false]);

        $this->getJson('/api/menu-items')->assertForbidden();
    }

    // ---- Changing the menu: permissions ----

    public function test_cashier_cannot_change_the_menu(): void
    {
        $this->actingAsStaff('cashier@coffee.test');
        $category = Category::first();
        $item = MenuItem::first();

        $this->postJson('/api/categories', $this->categoryInput())->assertForbidden();
        $this->putJson("/api/categories/{$category->category_id}", $this->categoryInput())->assertForbidden();
        $this->postJson('/api/menu-items', $this->itemInput())->assertForbidden();
        $this->putJson("/api/menu-items/{$item->item_id}", $this->itemInput())->assertForbidden();
    }

    // ---- Categories ----

    public function test_admin_can_create_a_category(): void
    {
        $this->actingAsStaff('admin@coffee.test');

        $response = $this->postJson('/api/categories', $this->categoryInput());

        $response->assertCreated()
            ->assertJsonPath('name', 'Smoothies')
            ->assertJsonPath('display_order', 4)
            ->assertJsonPath('is_active', true);

        $this->assertStringStartsWith('smoothies-', $response->json('slug'));
        $this->assertDatabaseHas('categories', ['name' => 'Smoothies']);
    }

    public function test_admin_can_update_a_category(): void
    {
        $this->actingAsStaff('admin@coffee.test');
        $category = Category::where('name', 'Tea')->first();

        $this->putJson("/api/categories/{$category->category_id}", [
            'name' => 'Tea & Matcha',
            'display_order' => 2,
            'is_active' => false,
        ])->assertOk()
            ->assertJsonPath('name', 'Tea & Matcha')
            ->assertJsonPath('is_active', false);
    }

    public function test_category_can_keep_its_own_name_when_updated(): void
    {
        $this->actingAsStaff('admin@coffee.test');
        $category = Category::where('name', 'Tea')->first();

        $this->putJson("/api/categories/{$category->category_id}", [
            'name' => 'Tea',
            'display_order' => 9,
            'is_active' => true,
        ])->assertOk();
    }

    public function test_category_name_must_be_unique(): void
    {
        $this->actingAsStaff('admin@coffee.test');

        $this->postJson('/api/categories', $this->categoryInput(['name' => 'Coffee']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name']);
    }

    public function test_category_requires_valid_fields(): void
    {
        $this->actingAsStaff('admin@coffee.test');

        $this->postJson('/api/categories', ['display_order' => -1, 'is_active' => 'maybe'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'display_order', 'is_active']);
    }

    public function test_updating_a_missing_category_returns_404(): void
    {
        $this->actingAsStaff('admin@coffee.test');

        $this->putJson('/api/categories/999', $this->categoryInput())->assertNotFound();
    }

    // ---- Menu items ----

    public function test_admin_can_create_a_menu_item(): void
    {
        $this->actingAsStaff('admin@coffee.test');

        $this->postJson('/api/menu-items', $this->itemInput())
            ->assertCreated()
            ->assertJsonPath('code', 'CF100')
            ->assertJsonPath('base_price', '3.50');

        $this->assertDatabaseHas('menu_items', ['code' => 'CF100', 'name' => 'Mocha']);
    }

    public function test_admin_can_update_a_menu_item(): void
    {
        $this->actingAsStaff('admin@coffee.test');
        $item = MenuItem::where('code', 'CF002')->first();

        $this->putJson("/api/menu-items/{$item->item_id}", $this->itemInput([
            'code' => 'CF002',
            'name' => 'Americano (Large)',
            'base_price' => 2.5,
            'is_available' => false,
        ]))->assertOk()
            ->assertJsonPath('name', 'Americano (Large)')
            ->assertJsonPath('base_price', '2.50')
            ->assertJsonPath('is_available', false);
    }

    public function test_menu_item_code_must_be_unique(): void
    {
        $this->actingAsStaff('admin@coffee.test');

        $this->postJson('/api/menu-items', $this->itemInput(['code' => 'CF001']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['code']);
    }

    public function test_menu_item_rejects_invalid_values(): void
    {
        $this->actingAsStaff('admin@coffee.test');

        $this->postJson('/api/menu-items', $this->itemInput([
            'category_id' => 999,
            'base_price' => 1.999,
            'item_type' => 'dessert',
            'est_prep_time_minutes' => 500,
            'picture_url' => 'javascript:alert(1)',
        ]))->assertUnprocessable()
            ->assertJsonValidationErrors([
                'category_id',
                'base_price',
                'item_type',
                'est_prep_time_minutes',
                'picture_url',
            ]);
    }

    public function test_menu_item_price_must_be_above_zero(): void
    {
        $this->actingAsStaff('admin@coffee.test');

        $this->postJson('/api/menu-items', $this->itemInput(['base_price' => 0]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['base_price']);
    }

    // ---- Menu item photos ----

    public function test_admin_can_upload_a_menu_photo(): void
    {
        Storage::fake('public');
        $this->actingAsStaff('admin@coffee.test');

        $response = $this->postJson('/api/menu-items/upload-image', [
            'image' => UploadedFile::fake()->image('latte.jpg', 400, 400),
        ]);

        $response->assertCreated()->assertJsonStructure(['url']);

        $files = Storage::disk('public')->files('menu-items');
        $this->assertCount(1, $files);
        $this->assertStringEndsWith($files[0], $response->json('url'));
    }

    public function test_uploaded_photo_link_can_be_saved_on_an_item(): void
    {
        Storage::fake('public');
        $this->actingAsStaff('admin@coffee.test');

        $url = $this->postJson('/api/menu-items/upload-image', [
            'image' => UploadedFile::fake()->image('mocha.png'),
        ])->json('url');

        $this->postJson('/api/menu-items', $this->itemInput(['picture_url' => $url]))
            ->assertCreated()
            ->assertJsonPath('picture_url', $url);
    }

    public function test_photo_upload_rejects_other_file_types(): void
    {
        Storage::fake('public');
        $this->actingAsStaff('admin@coffee.test');

        $this->postJson('/api/menu-items/upload-image', [
            'image' => UploadedFile::fake()->create('menu.pdf', 100, 'application/pdf'),
        ])->assertUnprocessable()->assertJsonValidationErrors(['image']);

        $this->assertEmpty(Storage::disk('public')->allFiles());
    }

    public function test_photo_upload_rejects_files_over_2_mb(): void
    {
        Storage::fake('public');
        $this->actingAsStaff('admin@coffee.test');

        $this->postJson('/api/menu-items/upload-image', [
            'image' => UploadedFile::fake()->image('big.jpg')->size(3000),
        ])->assertUnprocessable()->assertJsonValidationErrors(['image']);
    }

    public function test_cashier_cannot_upload_a_menu_photo(): void
    {
        Storage::fake('public');
        $this->actingAsStaff('cashier@coffee.test');

        $this->postJson('/api/menu-items/upload-image', [
            'image' => UploadedFile::fake()->image('latte.jpg'),
        ])->assertForbidden();
    }

    // ---- Helpers ----

    private function actingAsStaff(string $email): Staff
    {
        $staff = Staff::with('role')->where('email', $email)->firstOrFail();
        Sanctum::actingAs($staff);

        return $staff;
    }

    private function categoryInput(array $overrides = []): array
    {
        return array_merge([
            'name' => 'Smoothies',
            'display_order' => 4,
            'is_active' => true,
        ], $overrides);
    }

    private function itemInput(array $overrides = []): array
    {
        return array_merge([
            'category_id' => Category::where('name', 'Coffee')->value('category_id'),
            'code' => 'CF100',
            'name' => 'Mocha',
            'picture_url' => null,
            'base_price' => 3.5,
            'item_type' => 'drink',
            'est_prep_time_minutes' => 5,
            'is_available' => true,
        ], $overrides);
    }
}
