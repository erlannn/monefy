<?php

namespace App\Http\Controllers;

use App\Http\Requests\CategoryRequest;
use App\Models\Category;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class CategoryController extends Controller
{
    public function store(CategoryRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $data['user_id'] = $request->user()->id;
        $data['color'] = $data['color'] ?? ($data['type'] === 'income' ? '#10b981' : '#f43f5e');
        $data['icon'] = $data['icon'] ?? 'Tag';

        Category::create($data);

        return back()->with('success', 'Kategori baru berhasil ditambahkan!');
    }

    public function update(CategoryRequest $request, Category $category): RedirectResponse
    {
        if ($category->user_id !== $request->user()->id) {
            abort(403);
        }

        $category->update($request->validated());

        return back()->with('success', 'Kategori berhasil diperbarui!');
    }

    public function destroy(Request $request, Category $category): RedirectResponse
    {
        if ($category->user_id !== $request->user()->id) {
            abort(403);
        }

        $sameTypeCount = Category::where('user_id', $request->user()->id)
            ->where('type', $category->type)
            ->count();

        if ($sameTypeCount <= 1) {
            return back()->with('error', 'Minimal sisakan 1 kategori untuk setiap tipe transaksi.');
        }

        $category->delete();

        return back()->with('success', 'Kategori berhasil dihapus.');
    }
}
