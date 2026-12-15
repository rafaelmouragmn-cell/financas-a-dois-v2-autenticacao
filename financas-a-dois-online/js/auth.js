async function login(email, password) {

    const { data, error } =
        await supabaseClient.auth.signInWithPassword({
            email: email,
            password: password
        });

    if (error) {
        throw error;
    }

    return data;
}

async function logout() {

    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        throw error;
    }

    window.location.replace("login.html");
}

async function verificarSessao() {

    const { data, error } =
        await supabaseClient.auth.getSession();

    if (error) {
        throw error;
    }

    return data.session;
}