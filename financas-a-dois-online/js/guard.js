let acessoMembro = null;
/* Verifica autenticação e vínculo com a família antes de iniciar a interface. */
async function protegerPagina() {
    document.body.style.visibility = 'hidden';

    try {
        const { data, error } = await supabaseClient.auth.getUser();
        if (error || !data?.user) {
            window.location.replace('login.html');
            return false;
        }

        const { data: membro, error: erroMembro } = await supabaseClient
            .from('membros')
            .select('familia_id, papel, pessoa')
            .eq('usuario_id', data.user.id)
            .single();

        if (erroMembro || !membro) {
            console.error('Não foi possível validar o vínculo:', erroMembro?.message || 'Membro ausente.');
            window.location.replace('login.html?acesso=negado');
            return false;
        }

        acessoMembro = {...membro, usuario_id:data.user.id, email:data.user.email};
        return true;
    } catch (error) {
        console.error('Falha ao verificar acesso:', error.message);
        window.location.replace('login.html?acesso=erro');
        return false;
    }
}

// init.js aguarda esta promessa antes de ler e apresentar os dados online.
const acessoAutorizado = protegerPagina();
