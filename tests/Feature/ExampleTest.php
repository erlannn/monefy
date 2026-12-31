<?php

test('tamu diarahkan ke halaman login saat membuka halaman utama', function () {
    $response = $this->get(route('home'));

    $response->assertRedirect(route('login'));
});
