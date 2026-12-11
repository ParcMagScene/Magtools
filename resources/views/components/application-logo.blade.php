{{-- Logo du site : fichier réel remplaçable dans public/images/logo/logo.png sans toucher au code --}}
<img src="{{ asset('images/logo/logo.png') }}" alt="{{ config('app.name', 'Magscene Tools') }}" {{ $attributes->merge(['class' => 'object-contain']) }}>
