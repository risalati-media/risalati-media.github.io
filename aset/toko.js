/* 23 Des 2026: fungsi bersama /checkout dan /berhasil. Data dari server selalu dipasang lewat textContent. */
(function () {
  'use strict';
  var lokal = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var T = window.Toko = {
    SERVER: lokal ? 'http://127.0.0.1:8799' : 'https://aktivasi-khn.server-aktivasi-khn.workers.dev',
    LINK_IPHONE: 'https://risalati-media.github.io/kalkulator-haid-nifas/',
    // satu klik langsung mengunduh APK (halaman /unduh mencari berkas APK di rilis terbaru)
    LINK_UNDUH: lokal ? '../unduh/' : 'https://risalati-media.github.io/unduh/',
    LINK_WA_BANTUAN: '',
  };
  T.$ = function (id) { return document.getElementById(id); };
  T.el = function (tag, kelas, teks) { var e = document.createElement(tag); if (kelas) e.className = kelas; if (teks != null) e.textContent = teks; return e; };
  T.rupiah = function (x) { return 'Rp' + String(x).replace(/\B(?=(\d{3})+$)/g, '.'); };
  T.kirim = function (jalan, data) {
    return fetch(T.SERVER + jalan, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json(); });
  };
  /** 24 Des 2026: pasang harga dan sisa kuota perkenalan dari server. Sesudah kuota habis, coretan hilang. */
  T.pasangHarga = function (h) {
    var semua = function (sifat, f) { document.querySelectorAll('[data-' + sifat + ']').forEach(function (e) { f(e, h.harga[e.dataset[sifat]]); }); };
    semua('harga', function (e, x) { if (x) e.textContent = T.rupiah(x.jual); });
    semua('normal', function (e, x) { if (x) e.textContent = T.rupiah(x.normal); });
    semua('coret', function (e, x) { if (x) e.textContent = T.rupiah(x.normal); e.hidden = !h.perkenalan; });
    semua('perkenalan', function (e) { e.hidden = !h.perkenalan; });
    semua('biasa', function (e) { e.hidden = h.perkenalan; });
    semua('sisa', function (e) { e.textContent = 'Sisa ' + h.sisa + ' dari ' + h.kuota + '.'; });
  };
  T.muatHarga = function () {
    return fetch(T.SERVER + '/v1/harga').then(function (r) { return r.json(); }).then(function (h) { if (h.ok) T.pasangHarga(h); }).catch(function () { /* tanpa internet: harga yang tertulis; server memeriksa lagi saat memesan */ });
  };
  // pesanan terakhir disimpan di HP pembeli (kunci "pesanan", sama dengan halaman lama)
  T.ambil = function () { try { return JSON.parse(localStorage.getItem('pesanan')); } catch (e) { return null; } };
  T.simpan = function (x) { try { x ? localStorage.setItem('pesanan', JSON.stringify(x)) : localStorage.removeItem('pesanan'); } catch (e) { /* abaikan */ } };
  T.tombolSalin = function (teks, label) {
    label = label || 'Salin';
    var b = T.el('button', 'salin', label); b.type = 'button';
    b.addEventListener('click', function () {
      (navigator.clipboard ? navigator.clipboard.writeText(teks) : Promise.reject()).then(function () { b.textContent = 'Tersalin'; }, function () { prompt('Salin teks ini:', teks); });
      setTimeout(function () { b.textContent = label; }, 2000);
    });
    return b;
  };
  var snapDimuat = null;
  T.muatSnap = function (klien, produksi) {
    if (snapDimuat) return snapDimuat;
    snapDimuat = new Promise(function (ok, gagal) {
      var sc = document.createElement('script');
      sc.src = produksi ? 'https://app.midtrans.com/snap/snap.js' : 'https://app.sandbox.midtrans.com/snap/snap.js';
      sc.setAttribute('data-client-key', klien);
      sc.onload = function () { ok(window.snap); };
      sc.onerror = function () { snapDimuat = null; gagal(new Error('snap')); };
      document.head.append(sc);
    });
    return snapDimuat;
  };
  /** buka popup Midtrans untuk pesanan p {nomor, rahasia}. cb: {selesai(), gagal(alasan)} */
  T.bayar = function (p, metode, cb) {
    return T.kirim('/v1/bayar', { nomor: p.nomor, rahasia: p.rahasia, metode: metode || undefined }).then(function (r) {
      if (!r.ok) return cb.gagal(r.alasan);
      return T.muatSnap(r.klien, r.produksi).then(function (snap) {
        snap.pay(r.token, {
          onSuccess: function () { cb.selesai('lunas'); },
          onPending: function () { cb.selesai('menunggu'); },
          onError: function () { cb.gagal('midtrans'); },
          onClose: function () { cb.selesai('tutup'); },
        });
      });
    }).catch(function () { cb.gagal('jaringan'); });
  };
})();
