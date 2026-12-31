<?php

namespace App\Http\Middleware;

use App\Models\Account;
use App\Models\Category;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $request->user(),
            ],
            'sharedAccounts' => fn () => $request->user()
                ? Account::where('user_id', $request->user()->id)
                    ->where('is_active', true)
                    ->orderBy('id')
                    ->get(['id', 'name', 'type', 'initial_balance', 'current_balance', 'color', 'icon', 'account_number'])
                : [],
            'sharedCategories' => fn () => $request->user()
                ? Category::where('user_id', $request->user()->id)
                    ->orderBy('type')
                    ->orderBy('name')
                    ->get(['id', 'name', 'type', 'color', 'icon'])
                : [],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ];
    }
}
