<nav x-data="{ open: false }" class="bg-white dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700">
    <!-- Primary Navigation Menu -->
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between h-16">
            <div class="flex">
                <!-- Logo -->
                <div class="shrink-0 flex items-center">
                    <a href="{{ route('home') }}">
                        <x-application-logo class="block h-9 w-auto" />
                    </a>
                </div>

                <!-- Navigation Links -->
                <div class="hidden space-x-8 sm:-my-px sm:ms-10 sm:flex">
                    <x-nav-link :href="route('prep-lists.index')" :active="request()->routeIs('prep-lists.*')">
                        {{ __('Mes listes') }}
                    </x-nav-link>

                    {{-- Menus Lumière / Son / Vidéo : ouverture au survol/clic sur desktop, piloté par Alpine (plus fiable qu'un pur CSS group-hover) --}}
                    <div class="relative flex items-center" x-data="{ open: false }" @mouseenter="open = true" @mouseleave="open = false" @keydown.escape="open = false">
                        <button type="button" @click="open = ! open" :aria-expanded="open.toString()"
                            class="inline-flex items-center px-1 pt-1 border-b-2 border-transparent text-sm font-medium leading-5 text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 hover:border-gray-300 dark:hover:border-slate-600 focus:outline-none transition duration-150 ease-in-out">
                            {{ __('Lumière') }}

                            <svg class="ms-1 fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                                <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" />
                            </svg>
                        </button>

                        <div :class="{ 'hidden': ! open, 'block': open }" class="hidden absolute left-0 top-full z-50 w-48 pt-2" @click.outside="open = false">
                            <div class="rounded-md shadow-lg ring-1 ring-black ring-opacity-5 dark:ring-white/10 py-1 bg-white dark:bg-slate-800">
                                <x-dropdown-link :href="route('outils.lumiere.fixture-library.index')">
                                    {{ __('Librairie Fixture') }}
                                </x-dropdown-link>

                                <x-dropdown-link :href="route('outils.lumiere.truss-spacing')">
                                    {{ __('Répartition sur pont') }}
                                </x-dropdown-link>

                                <x-dropdown-link :href="route('outils.lumiere.dmx-patch')">
                                    {{ __('Patch DMX') }}
                                </x-dropdown-link>

                                <x-dropdown-link :href="route('outils.lumiere.bloc')">
                                    {{ __('Bloc') }}
                                </x-dropdown-link>
                            </div>
                        </div>
                    </div>

                    <div class="relative flex items-center" x-data="{ open: false }" @mouseenter="open = true" @mouseleave="open = false" @keydown.escape="open = false">
                        <button type="button" @click="open = ! open" :aria-expanded="open.toString()"
                            class="inline-flex items-center px-1 pt-1 border-b-2 border-transparent text-sm font-medium leading-5 text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 hover:border-gray-300 dark:hover:border-slate-600 focus:outline-none transition duration-150 ease-in-out">
                            {{ __('Son') }}

                            <svg class="ms-1 fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                                <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" />
                            </svg>
                        </button>

                        <div :class="{ 'hidden': ! open, 'block': open }" class="hidden absolute left-0 top-full z-50 w-48 pt-2" @click.outside="open = false">
                            <div class="rounded-md shadow-lg ring-1 ring-black ring-opacity-5 dark:ring-white/10 py-1 bg-white dark:bg-slate-800">
                                <x-dropdown-link :href="route('outils.son.rack-builder')">
                                    {{ __('Rack Builder') }}
                                </x-dropdown-link>
                            </div>
                        </div>
                    </div>

                    <div class="relative flex items-center" x-data="{ open: false }" @mouseenter="open = true" @mouseleave="open = false" @keydown.escape="open = false">
                        <button type="button" @click="open = ! open" :aria-expanded="open.toString()"
                            class="inline-flex items-center px-1 pt-1 border-b-2 border-transparent text-sm font-medium leading-5 text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 hover:border-gray-300 dark:hover:border-slate-600 focus:outline-none transition duration-150 ease-in-out">
                            {{ __('Vidéo') }}

                            <svg class="ms-1 fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                                <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" />
                            </svg>
                        </button>

                        <div :class="{ 'hidden': ! open, 'block': open }" class="hidden absolute left-0 top-full z-50 w-56 pt-2" @click.outside="open = false">
                            <div class="rounded-md shadow-lg ring-1 ring-black ring-opacity-5 dark:ring-white/10 py-1 bg-white dark:bg-slate-800">
                                {{-- Le générateur de mire est sur la même page que le calcul ratio --}}
                                <x-dropdown-link :href="route('outils.video.ratio-calculator')">
                                    {{ __('Calcul ratio et mire') }}
                                </x-dropdown-link>

                                <x-dropdown-link :href="route('outils.video.projection')">
                                    {{ __('Calcul de projection') }}
                                </x-dropdown-link>

                                <x-dropdown-link :href="route('outils.video.signal-bandwidth')">
                                    {{ __('Débit des signaux') }}
                                </x-dropdown-link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="flex items-center gap-2 sm:ms-6">
                <!-- Theme Toggle -->
                <button
                    x-data
                    @click="document.documentElement.classList.toggle('dark'); localStorage.setItem('theme', document.documentElement.classList.contains('dark') ? 'dark' : 'light');"
                    class="p-2 rounded-md text-gray-400 dark:text-slate-400 hover:text-gray-600 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-700 focus:outline-none transition duration-150 ease-in-out"
                    aria-label="{{ __('Basculer le mode sombre') }}"
                >
                    <svg class="h-5 w-5 dark:hidden" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                    </svg>
                    <svg class="hidden h-5 w-5 dark:block" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                </button>

                <!-- Admin -->
                @if (session('admin_authenticated'))
                    <div class="hidden sm:flex sm:items-center gap-3">
                        <a href="{{ route('admin.dashboard') }}" class="text-sm font-medium text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 transition duration-150 ease-in-out">
                            {{ __('Admin') }}
                        </a>

                        <form method="POST" action="{{ route('admin.logout') }}">
                            @csrf
                            <button type="submit" class="text-sm font-medium text-gray-400 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-300 transition duration-150 ease-in-out">
                                {{ __('Déconnexion') }}
                            </button>
                        </form>
                    </div>
                @else
                    <div class="hidden sm:flex sm:items-center">
                        <a href="{{ route('admin.login') }}" class="text-sm font-medium text-gray-400 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-300 transition duration-150 ease-in-out">
                            {{ __('Admin') }}
                        </a>
                    </div>
                @endif

                <!-- Hamburger -->
                <div class="-me-2 flex items-center sm:hidden">
                    <button @click="open = ! open" class="inline-flex items-center justify-center p-2 rounded-md text-gray-400 dark:text-slate-400 hover:text-gray-500 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-700 focus:outline-none focus:bg-gray-100 dark:focus:bg-slate-700 focus:text-gray-500 transition duration-150 ease-in-out">
                        <svg class="h-6 w-6" stroke="currentColor" fill="none" viewBox="0 0 24 24">
                            <path :class="{'hidden': open, 'inline-flex': ! open }" class="inline-flex" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
                            <path :class="{'hidden': ! open, 'inline-flex': open }" class="hidden" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    </div>

    <!-- Responsive Navigation Menu -->
    <div :class="{'block': open, 'hidden': ! open}" class="hidden sm:hidden">
        <div class="pt-2 pb-3 space-y-1">
            <x-responsive-nav-link :href="route('prep-lists.index')" :active="request()->routeIs('prep-lists.*')">
                {{ __('Mes listes') }}
            </x-responsive-nav-link>

            {{-- Catégorie : Lumière --}}
            <div class="px-4 pt-3 pb-1 text-sm font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                {{ __('Lumière') }}
            </div>
            <div class="ml-4 pl-2 border-l-2 border-slate-200 dark:border-slate-700 space-y-1">
                <x-responsive-nav-link :href="route('outils.lumiere.fixture-library.index')" :active="request()->routeIs('outils.lumiere.fixture-library.*')">
                    <span class="text-slate-300 dark:text-slate-600 me-1">–</span>{{ __('Librairie Fixture') }}
                </x-responsive-nav-link>

                <x-responsive-nav-link :href="route('outils.lumiere.truss-spacing')" :active="request()->routeIs('outils.lumiere.truss-spacing')">
                    <span class="text-slate-300 dark:text-slate-600 me-1">–</span>{{ __('Répartition sur pont') }}
                </x-responsive-nav-link>

                <x-responsive-nav-link :href="route('outils.lumiere.dmx-patch')" :active="request()->routeIs('outils.lumiere.dmx-patch')">
                    <span class="text-slate-300 dark:text-slate-600 me-1">–</span>{{ __('Patch DMX') }}
                </x-responsive-nav-link>

                <x-responsive-nav-link :href="route('outils.lumiere.bloc')" :active="request()->routeIs('outils.lumiere.bloc')">
                    <span class="text-slate-300 dark:text-slate-600 me-1">–</span>{{ __('Bloc') }}
                </x-responsive-nav-link>
            </div>

            {{-- Catégorie : Son --}}
            <div class="px-4 pt-3 pb-1 text-sm font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                {{ __('Son') }}
            </div>
            <div class="ml-4 pl-2 border-l-2 border-slate-200 dark:border-slate-700 space-y-1">
                <x-responsive-nav-link :href="route('outils.son.rack-builder')" :active="request()->routeIs('outils.son.rack-builder')">
                    <span class="text-slate-300 dark:text-slate-600 me-1">–</span>{{ __('Rack Builder') }}
                </x-responsive-nav-link>
            </div>

            {{-- Catégorie : Vidéo --}}
            <div class="px-4 pt-3 pb-1 text-sm font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                {{ __('Vidéo') }}
            </div>
            <div class="ml-4 pl-2 border-l-2 border-slate-200 dark:border-slate-700 space-y-1">
                <x-responsive-nav-link :href="route('outils.video.ratio-calculator')" :active="request()->routeIs('outils.video.ratio-calculator')">
                    <span class="text-slate-300 dark:text-slate-600 me-1">–</span>{{ __('Calcul ratio et mire') }}
                </x-responsive-nav-link>

                <x-responsive-nav-link :href="route('outils.video.projection')" :active="request()->routeIs('outils.video.projection')">
                    <span class="text-slate-300 dark:text-slate-600 me-1">–</span>{{ __('Calcul de projection') }}
                </x-responsive-nav-link>

                <x-responsive-nav-link :href="route('outils.video.signal-bandwidth')" :active="request()->routeIs('outils.video.signal-bandwidth')">
                    <span class="text-slate-300 dark:text-slate-600 me-1">–</span>{{ __('Débit des signaux') }}
                </x-responsive-nav-link>
            </div>
        </div>

        <!-- Admin -->
        <div class="pt-4 pb-1 border-t border-gray-200 dark:border-slate-700">
            <div class="px-4 space-y-1">
                @if (session('admin_authenticated'))
                    <x-responsive-nav-link :href="route('admin.dashboard')">
                        {{ __('Admin') }}
                    </x-responsive-nav-link>

                    <form method="POST" action="{{ route('admin.logout') }}">
                        @csrf

                        <x-responsive-nav-link :href="route('admin.logout')"
                                onclick="event.preventDefault();
                                            this.closest('form').submit();">
                            {{ __('Déconnexion Admin') }}
                        </x-responsive-nav-link>
                    </form>
                @else
                    <x-responsive-nav-link :href="route('admin.login')">
                        {{ __('Admin') }}
                    </x-responsive-nav-link>
                @endif
            </div>
        </div>
    </div>
</nav>
