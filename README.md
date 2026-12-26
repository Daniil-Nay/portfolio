# Портфолио — лендинг для откликов

Статический одностраничный сайт-портфолио: чистый HTML + CSS, без внешних CDN,
шрифтов из сети и JS-фреймворков. Открывается как файл и деплоится на любой
статический хостинг или VPS.

## Структура

```
site/
├── index.html        # RU-версия (семантическая разметка, 6 кейсов, FAQ)
├── en/
│   ├── index.html    # EN-версия, те же CSS/JS
│   └── demo/index.html
├── demo/
│   ├── index.html    # интерактивное RAG-демо
│   └── rag-demo*.png
├── assets/
│   ├── style.css     # тёмная тема, адаптив
│   └── app.js        # reveal, count-up, терминал, копирование email
└── README.md         # этот файл
```

Языки: `/` — русская версия, `/en/` — английская. Переключатель RU/EN — в шапке
обеих версий; страницы связаны `hreflang` (`ru`, `en`, `x-default`) и `canonical`.
Блоки страницы: `#top`, `#services`, `#cases`, `#stack`, `#process`, `#faq`, `#contacts`.

## Что заменить перед публикацией

В `index.html` блок `#contacts` — ссылки-заглушки с `href="#"`:

| Метка | Найти | Заменить на |
|---|---|---|
| Telegram | `@username` | реальный ник и `https://t.me/<ник>` |
| GitHub | `github.com/username` | реальный профиль |
| Email | `mail@example.com` | `mailto:<адрес>` |
| Резюме | `ssylka-na-rezume.pdf` | ссылка на PDF или удалить карточку |

После замены строку `<p class="disclaimer">…</p>` можно удалить.
Год в футере (`<span id="year">2026</span>`) — статичный, JS не используется.

## Локальный превью

```bash
cd site
python3 -m http.server 8000
# открыть http://localhost:8000 — Ctrl+C чтобы остановить
```

## Деплой на VPS

Вариант 1 — nginx (рекомендуется, HTTPS через certbot).

```bash
# 1. Копируем файлы на сервер (rsync по SSH)
rsync -avz --delete ./site/ user@SERVER:/var/www/portfolio/

# 2. Разрешения
sudo chown -R www-data:www-data /var/www/portfolio   # на сервере
sudo chmod -R a+rX /var/www/portfolio

# 3. Конфиг nginx: /etc/nginx/sites-available/portfolio
sudo tee /etc/nginx/sites-available/portfolio >/dev/null <<'EOF'
server {
    listen 80;
    server_name portfolio.example.com;   # заменить на домен или IP

    root /var/www/portfolio;
    index index.html;

    # сжатие текста
    gzip on;
    gzip_types text/css application/javascript image/svg+xml;

    # кэш статики
    location /assets/ {
        expires 7d;
        add_header Cache-Control "public, immutable";
    }

    location / {
        try_files $uri $uri/ =404;
        add_header X-Content-Type-Options nosniff;
        add_header X-Frame-Options SAMEORIGIN;
        add_header Referrer-Policy no-referrer-when-downgrade;
    }

    # Basic Auth (по желанию — если ссылка не должна быть публичной)
    # auth_basic "Portfolio";
    # auth_basic_user_file /etc/nginx/.htpasswd;
    # access_log off;   # не светить IP заказчиков
}
EOF

sudo ln -s /etc/nginx/sites-available/portfolio /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

HTTPS бесплатно:

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d portfolio.example.com
```

Basic Auth (если нужен пароль на вход):

```bash
sudo apt install -y apache2-utils
sudo htpasswd -c /etc/nginx/.htpasswd viewer   # задать пароль
# раскомментировать 3 строки auth_basic* в конфиге и перезагрузить nginx
```

Вариант 2 — быстрый запуск без nginx (python http.server + systemd).

```bash
# на сервере
sudo mkdir -p /opt/portfolio && sudo cp -r site/* /opt/portfolio/
sudo tee /etc/systemd/system/portfolio.service >/dev/null <<'EOF'
[Unit]
Description=Portfolio static server
After=network.target

[Service]
WorkingDirectory=/opt/portfolio
ExecStart=/usr/bin/python3 -m http.server 8080 --bind 127.0.0.1
Restart=always
User=www-data

[Install]
WantedBy=multi-user.target
EOF
sudo systemctl enable --now portfolio
# снаружи — через обратный прокси nginx (proxy_pass http://127.0.0.1:8080;)
# либо напрямую на порту 8080, если firewall открыт
```

> `python -m http.server` не рассчитан на публичный трафик (нет кэша, сжатия,
> защиты): только как временный запуск или через прокси с basic auth.

Вариант 3 — без VPS: GitHub Pages / Cloudflare Pages — залить папку `site/`
как корень публикации.

## Проверка после деплоя

```bash
curl -sI https://portfolio.example.com/ | head -n 5   # 200 OK
curl -sI https://portfolio.example.com/assets/style.css | grep -i cache
```

Веб-версия страницы без JS должна полностью работать: навигация — якоря,
формы и API-запросы отсутствуют.
