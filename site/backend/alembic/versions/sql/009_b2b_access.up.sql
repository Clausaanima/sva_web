-- B2B access: staff flag, password activation, invites, admin audit, message templates

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS password_set_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS is_staff BOOLEAN NOT NULL DEFAULT false;

UPDATE users
SET password_set_at = COALESCE(password_set_at, created_at, NOW())
WHERE password_set_at IS NULL;

CREATE TABLE user_invites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    code_hash TEXT NOT NULL,
    purpose TEXT NOT NULL DEFAULT 'first_access',
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_user_invites_user_active
    ON user_invites (user_id)
    WHERE used_at IS NULL AND revoked_at IS NULL;

CREATE TABLE admin_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_staff_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    target_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    meta JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_admin_audit_target ON admin_audit_log (target_user_id, created_at DESC);

CREATE TABLE admin_message_templates (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO admin_message_templates (id, title, body) VALUES
(
    'first_access',
    'Первый вход',
    $tmpl$Добрый день!

Для вас открыт доступ к B2B-кабинету {{site_name}}.

1) Перейдите: {{login_url}}
2) Нажмите «Первый вход»
3) Введите код: {{access_code}}
   (действует до {{code_expires}})
4) Придумайте пароль

Быстрый переход: {{welcome_url}}

После настройки ваш логин: {{username}}
Вход в кабинет — через «Войти» на том же сайте.

Вопросы: {{manager_name}}, {{manager_phone}}

С уважением,
{{manager_name}}$tmpl$
),
(
    'access_code_reissue',
    'Повторная выдача кода',
    $tmpl$Добрый день!

Новый код доступа к {{site_name}}:

{{access_code}} (действует до {{code_expires}})

{{welcome_url}}

Логин: {{username}}

Контакты: {{manager_phone}}$tmpl$
),
(
    'password_reset',
    'Сброс пароля',
    $tmpl$Добрый день!

Для сброса пароля кабинета {{site_name}}:

1) {{login_url}} → «Первый вход»
2) Код: {{access_code}} (до {{code_expires}})
3) Задайте новый пароль

Ссылка: {{welcome_url}}

Логин без изменений: {{username}}

Контакты: {{manager_phone}}$tmpl$
),
(
    'access_reminder',
    'Напоминание',
    $tmpl$Добрый день!

Напоминаем: вам выдан доступ к {{site_name}}, но вход ещё не активирован.

Код: {{access_code}} (до {{code_expires}})
{{welcome_url}}
Логин: {{username}}$tmpl$
)
ON CONFLICT (id) DO NOTHING;
