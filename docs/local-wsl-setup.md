# Pz Server local no Windows com WSL 2

**Data: 9 de dezembro de 2026**

Este roteiro parte de um Ubuntu no WSL 2 e termina com o Pz Server acessível no navegador, login local configurado e a orchestration executando pipelines na mesma máquina. O teste de ponta a ponta usa a amostra DP1 do Training Set Maker. Execute cada etapa em ordem.

## 1. Habilite o Docker no Ubuntu do WSL

No **PowerShell do Windows**, confira a distribuição. Se o WSL precisar de atualização, rode `wsl --update`.

```powershell
wsl -l -v
```

O Ubuntu precisa aparecer com `VERSION 2`. Se aparecer `1`, use `wsl --set-version Ubuntu 2`, trocando `Ubuntu` pelo nome exato da sua distribuição.

1. Instale e abra o Docker Desktop no Windows. Em **Settings → General**, use o motor WSL 2. A opção pode já estar ativa por padrão.
2. Em **Settings → Resources → WSL Integration**, ative a integração para o Ubuntu e aplique a mudança. Use o modo de containers Linux.
3. Se o terminal do Ubuntu ainda mostrar `docker: command not found`, rode `wsl --shutdown` no PowerShell e reabra o Ubuntu com o Docker Desktop rodando.

Referências: [Instalação do Docker Desktop no Windows](https://docs.docker.com/desktop/setup/install/windows-install/) e [integração com WSL 2](https://docs.docker.com/desktop/features/wsl/).

Daqui em diante, rode os comandos no **terminal do Ubuntu**. Confirme que o cliente, o Compose e o daemon estão funcionando.

```bash
docker --version
docker compose version
docker run --rm hello-world
```

O último comando deve imprimir `Hello from Docker!`. O Docker Desktop fornece o Docker para o Ubuntu pela integração WSL.

## 2. Prepare a checkout e os submódulos

Se ainda precisar clonar o projeto, guarde-o no filesystem do Ubuntu, por exemplo em `~/linea`.

```bash
mkdir -p ~/linea
cd ~/linea
git clone https://github.com/linea-it/pzserver_app.git
```

Entre na raiz da sua checkout. O `code .` abre a pasta no VS Code, se você estiver usando o editor com a extensão WSL.

```bash
cd ~/linea/pzserver_app
git submodule update --init --recursive
git submodule status --recursive
id
```

O status deve listar `orchestration`, `orchestration/pipelines/training_set_maker` e `orchestration/pipelines/combine_redshift_dedup`. Um espaço antes do hash indica que o submódulo está no commit esperado. Um `-` indica que ainda falta inicializá-lo. Deixe o Git usar os commits fixados pelo projeto.

O setup validado usou `uid=1000` e `gid=1000`, que são os valores esperados pelos serviços locais. Se seu `id` mostrar outros números, revise o usuário dos containers e as permissões dos diretórios montados antes de seguir. O frontend e os serviços da orchestration usam `1000:1000` na configuração original.

## 3. Crie a configuração local

Os comandos abaixo preservam arquivos locais que já existam. Se você já tiver um `docker-compose.yml`, confira se ele veio do template integrado, `docker-compose-development-orch.yml`.

```bash
test -e .env || cp env_template .env
test -e .env.local || cp .env.local-template .env.local
test -e docker-compose.yml || cp docker-compose-development-orch.yml docker-compose.yml
test -e orchestration/pipelines/pipelines.yaml || cp orchestration/pipelines/pipelines.yaml.template orchestration/pipelines/pipelines.yaml

mkdir -p orchestration/db orchestration/processes orchestration/logs \
  archive/data archive/log/backend
```

Se você usou `cp -n` e o Ubuntu emitiu um aviso de portabilidade, confira que os arquivos de destino existem. Os comandos acima usam `test -e` para obter o mesmo efeito de preservar arquivos existentes.

Edite estes arquivos a partir da raiz do projeto. Para abrir os que começam com ponto no VS Code, você pode usar `code .env .env.local`.

1. Em `.env`, gere uma chave com `openssl rand -hex 32` e substitua o valor de `SECRET_KEY` pelo resultado. Adicione ou descomente `ORCHEST_URL=http://orchestrator`. Esse é o endereço interno do serviço no Docker. Mantenha as configurações locais de domínio dos templates. Os valores OAuth serão preenchidos depois que os admins estiverem disponíveis.
2. Em `docker-compose.yml`, encontre o serviço `frontend` e troque **apenas** `image: node:lts` por `image: node:24`. O projeto usa Yarn Classic. Durante o setup, a tag flutuante entregou Node 26, cuja imagem oficial deixou de incluir Yarn. A imagem Node 24 inclui o Yarn que o Compose usa. [Documentação da imagem oficial do Node](https://github.com/nodejs/docker-node#yarn-v1-classic-bundling)
3. Em `orchestration/pipelines/pipelines.yaml`, descomente os blocos inteiros de `training_set_maker` e `combine_redshift_dedup`. Preserve a indentação e `executor: 'local'` em ambos. Comente o bloco inteiro de `hello_world`, como fizemos no setup. Use os caminhos e as versões que vieram do template do submódulo.

O Compose integrado usa `orchestration/.env-app`, que já vem no submódulo. Ele também cria a rede `pz_orchestration-network` automaticamente. Os arquivos editados nesta etapa são configurações locais ignoradas pelo Git. Guarde as chaves e os segredos nesses arquivos e evite colá-los em tickets, chats ou logs.

## 4. Suba a stack e confira os endereços

```bash
docker compose config --quiet
docker compose up -d database
docker compose run --rm --no-deps frontend yarn install --frozen-lockfile
docker compose up -d --build
docker compose ps -a
```

Rode um comando por vez e corrija qualquer falha antes de seguir. `config --quiet` termina em silêncio quando a configuração é válida. A instalação do Yarn prepara `frontend/node_modules` usando o `yarn.lock`. O primeiro build pode levar vários minutos. PostgreSQL inicializa os dados em `pg_data/`, e os serviços `backend` e `orchestration-api` executam suas migrações ao iniciar.

No navegador do Windows ou no navegador integrado do VS Code, confira os endereços abaixo. Use HTTP para esta stack de desenvolvimento.

| Serviço | Endereço |
| --- | --- |
| Pz Server | [http://localhost/](http://localhost/) |
| Admin do Pz Server | [http://localhost/admin/](http://localhost/admin/) |
| API do Pz Server | [http://localhost/api/](http://localhost/api/) |
| Admin da orchestration | [http://localhost:8088/admin/](http://localhost:8088/admin/) |

A página inicial abre a tela de login. Os admins podem redirecionar para suas telas de login. Na primeira abertura, o Next.js pode levar um pouco mais de tempo para compilar a página. Se algum endereço falhar, consulte a seção de diagnóstico antes de avançar.

## 5. Crie os dois admins e carregue o exemplo DP1

Crie um superusuário em cada banco. Use o usuário do serviço correspondente para entrar em cada admin.

```bash
docker compose exec backend python manage.py createsuperuser
docker compose exec orchestration-api python manage.py createsuperuser
```

Em uma instalação nova, carregue a fixture antes de sincronizar os pipelines. A fixture cria os registros que `sync_pipelines` atualiza.

```bash
docker compose exec backend python manage.py loaddata initial_data
docker compose exec backend python manage.py sync_pipelines
docker compose exec backend python manage.py seed_local_dp1_specz
```

No setup validado, a fixture instalou 11 registros e a sincronização retornou `Updated: training_set_maker` e `Updated: combine_redshift_dedup`. O último comando registrou **DP1 Spectroscopic Sample** como produto oficial com 36.145 linhas. Ele copia a coleção HATS do volume `/datasets` para o arquivo local em `archive/data/` e usa como dono o primeiro superusuário ativo. Se tiver mais de um, passe `--username SEU_USUARIO_PZ` para escolher o dono. O comando de registro da amostra pode ser repetido. Reserve `loaddata initial_data` para a instalação inicial, pois a fixture tem chaves primárias fixas.

## 6. Cadastre as duas aplicações OAuth

Em cada formulário, selecione o superusuário **daquele admin**, mantenha `Client type` como **Confidential**, deixe vazias as URIs de redirecionamento e mantenha as demais opções padrão. Copie o `Client id` e o `Client secret` gerados **antes de salvar**. O segredo em texto original é o valor que deve ir nos arquivos locais.

| Admin | Nome sugerido | Authorization grant type | Onde salvar o ID e o segredo |
| --- | --- | --- | --- |
| [Pz Server → Add application](http://localhost/admin/oauth2_provider/application/add/) | `Pz Server Local` | **Resource owner password-based** | `DJANGO_OAUTH_CLIENT_ID` e `DJANGO_OAUTH_CLIENT_SECRET` em `.env` **e** `.env.local` |
| [Orchestration → Add application](http://localhost:8088/admin/oauth2_provider/application/add/) | `Pz Server Local` | **Client credentials** | `ORCHEST_CLIENT_ID` e `ORCHEST_CLIENT_SECRET` apenas em `.env` |

Depois de preencher os arquivos e salvar as duas aplicações, recrie os serviços que leem a configuração. O Nginx é recriado junto para resolver novamente os endereços dos containers.

```bash
docker compose up -d --force-recreate backend pzbeat pzworker frontend nginx
```

Abra [http://localhost/login](http://localhost/login) e entre com o **usuário e a senha do superusuário do Pz Server**. Os dados OAuth ficam nos arquivos e o Pz Server os usa para autenticar a aplicação. Se aparecer um erro em `refreshToken`, siga o diagnóstico de sessão abaixo.

## 7. Faça uma rodada local do Training Set Maker

1. Com a sessão aberta, entre em [Training Set Maker](http://localhost/training_set_maker). Se você fez login por `127.0.0.1`, use [o mesmo endereço IP para abrir o pipeline](http://127.0.0.1/training_set_maker) e continuar na mesma sessão.
2. Preencha **Training set name**, por exemplo `Teste local DP1`. Em **Redshift Catalog**, selecione **DP1 Spectroscopic Sample**. O filtro **Official products** ajuda a encontrá-lo.
3. Em **Objects catalog**, selecione **DP1**. Mantenha a configuração básica do exemplo, com índice `objectId`, fluxo `cModel` e correção de extinção `None`. Escolha um formato de saída, por exemplo `csv`.
4. Clique em **Run**. A confirmação indica que o job foi submetido. Clique em **OK** para ir à lista de produtos e acompanhe ali até o resultado aparecer. Para acompanhar a execução pelo terminal, use `docker compose logs -f orchestration-local-worker pzworker`.

Ver o formulário e o catálogo DP1 confirma que a configuração está acessível. A saída aparecer na lista de produtos confirma a execução e o retorno do resultado ao Pz Server.

## Diagnóstico dos problemas que encontramos

### O navegador mostra `ERR_CONNECTION_REFUSED`

```bash
docker compose ps -a
docker compose logs --tail=80 frontend nginx
```

No nosso caso, `docker compose up` informou `Started`, mas o `frontend` e o `nginx` tinham saído logo depois. O frontend registrou `Cannot find module '/app/yarn'` com Node 26, e o Nginx registrou `host not found in upstream "frontend:3000"`. Após fixar `image: node:24` no **Compose local**, estes dois comandos resolveram sem refazer o build do backend.

```bash
docker compose run --rm --no-deps frontend yarn install --frozen-lockfile
docker compose up -d --no-deps frontend nginx
```

Se os containers permanecem ativos, teste os endereços a partir do Ubuntu. O `-L` segue o redirecionamento para o login.

```bash
curl -sS -L --max-time 60 -o /dev/null -w 'Pz Server: %{http_code}\n' http://localhost/
curl -sS -L --max-time 20 -o /dev/null -w 'Pz Admin: %{http_code}\n' http://localhost/admin/
curl -sS -L --max-time 20 -o /dev/null -w 'Orchestration Admin: %{http_code}\n' http://localhost:8088/admin/
```

Depois da primeira compilação do Next.js, confirmamos `200` nas três URLs. Se um admin der `502`, verifique a inicialização e as migrações com `docker compose logs --tail=80 backend orchestration-api`.

### O navegador mostra `AxiosError 400` em `refreshToken`

O erro ocorreu no navegador integrado do VS Code após a configuração OAuth. Os logs mostraram `401` em `/api/logged_user/` seguido de `400` em `/api/auth/token` na tentativa de renovar a sessão. Na investigação, comparamos em memória os valores servidos pelo frontend, os valores carregados pelo backend e o cadastro do Django. A aplicação estava presente, o ID e o segredo correspondiam, e o cadastro era `confidential` com grant `password`. Nenhuma credencial foi exibida.

O login funcionou abrindo [http://127.0.0.1/login](http://127.0.0.1/login) no próprio navegador do VS Code e entrando de novo. `127.0.0.1` e `localhost` usam cookies separados. Continue no endereço em que fez login ou limpe os cookies de `localhost` para voltar a usá-lo.

Se o erro aparecer **depois de clicar em Entrar** numa sessão limpa, confira no admin do Pz Server o tipo de aplicação e o grant. Confira também se `.env` e `.env.local` usam os valores originais da mesma aplicação e se os serviços foram recriados após a edição. Caso precise compartilhar um erro, envie apenas o código HTTP e o campo `error` da resposta, sem incluir a requisição, cookies ou tokens.

## Pare e retome o ambiente

```bash
docker compose stop
docker compose up -d
```

Use o primeiro comando para parar e o segundo para voltar a trabalhar. A configuração continua nos arquivos locais, o banco do Pz Server em `pg_data/`, o banco da orchestration em `orchestration/db/`, os dados dos produtos em `archive/data/` e os diretórios de execução em `orchestration/processes/`.
