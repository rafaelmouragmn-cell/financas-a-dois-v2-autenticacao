const form = document.getElementById("login-form");
const message = document.getElementById("message");
const button = document.getElementById("login-button");

const motivo = new URLSearchParams(window.location.search).get('acesso');
if (motivo === 'negado' || motivo === 'erro') {
    message.style.color = '#dc2626';
    message.textContent = motivo === 'negado'
        ? 'Não foi possível validar seu acesso à família. Verifique o vínculo e as permissões no Supabase.'
        : 'Não foi possível conectar ou iniciar o sistema. Verifique a internet e tente novamente.';
}


form.addEventListener("submit", async function(event) {

    event.preventDefault();

    const email = document.getElementById("email").value.trim();

    const password = document.getElementById("password").value;

    button.disabled = true;
    button.textContent = "Entrando...";

    message.textContent = "";

    try {

        await login(email, password);

        message.style.color = "#187451";
        message.textContent = "Login realizado com sucesso!";

        window.location.replace("index.html");

    } catch (error) {

        message.style.color = "#dc2626";

        if (error.message === "Invalid login credentials") {

            message.textContent = "E-mail ou senha incorretos.";

        } else if (error.message === "Email not confirmed") {

            message.textContent = "Seu e-mail ainda não foi confirmado.";

        } else {

            message.textContent = "Não foi possível entrar. Tente novamente.";

        }

        console.error(error.message);

    } finally {

        button.disabled = false;
        button.textContent = "Entrar no sistema";

    }

});