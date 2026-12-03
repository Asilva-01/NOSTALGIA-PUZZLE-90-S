# Keystore de release (Windows)

Esta chave assina todas as atualizações do Nostalgia Puzzle 90's na Play. Se o arquivo ou a senha se perderem, não dá para atualizar o mesmo app. Guarde um backup em lugar seguro (e fora do repositório).

O `keytool` já vem com o JDK. No notebook, use o **Prompt de Comando** ou o **PowerShell**.

## 1. Confirme o JDK

```bat
java -version
keytool
```

Se o comando não existir, instale o JDK 21 (Temurin ou Oracle) e abra um terminal novo.

## 2. Crie a pasta e o arquivo

Escolha uma pasta **fora** do repositório, por exemplo `C:\Users\SEU_USUARIO\keystore-nostalgia`.

```bat
mkdir C:\Users\SEU_USUARIO\keystore-nostalgia
keytool -genkeypair -v -keystore C:\Users\SEU_USUARIO\keystore-nostalgia\nostalgia-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias nostalgia-release
```

O `keytool` pede:

- senha do arquivo (keystore);
- senha da chave (pode ser a mesma);
- nome, organização, cidade, estado e país (`BR`).

Anote a senha e o alias `nostalgia-release`. Não coloque o `.jks` no Git, no Drive público nem no chat.

## 3. Variáveis que o build espera

No PowerShell, na pasta do monorepo, **antes** de gerar o AAB de verdade:

```powershell
$env:ANDROID_KEYSTORE_FILE="C:\Users\SEU_USUARIO\keystore-nostalgia\nostalgia-release.jks"
$env:ANDROID_KEYSTORE_PASSWORD="sua-senha-do-arquivo"
$env:ANDROID_KEY_ALIAS="nostalgia-release"
$env:ANDROID_KEY_PASSWORD="sua-senha-da-chave"

npm run android:bundle:release -w @puzzle-universe/nostalgia-90
```

No Prompt de Comando (`cmd`):

```bat
set ANDROID_KEYSTORE_FILE=C:\Users\SEU_USUARIO\keystore-nostalgia\nostalgia-release.jks
set ANDROID_KEYSTORE_PASSWORD=sua-senha-do-arquivo
set ANDROID_KEY_ALIAS=nostalgia-release
set ANDROID_KEY_PASSWORD=sua-senha-da-chave

npm run android:bundle:release -w @puzzle-universe/nostalgia-90
```

Saída: `apps/nostalgia-90/android/app/build/outputs/bundle/release/app-release.aab`.

As quatro variáveis são obrigatórias. Se faltar alguma, ou se o arquivo não existir, o Gradle assina com a keystore de **debug**. Esse pacote serve só para teste local — a Play rejeita e **não deve ser enviado**.

Não grave senha em `gradle.properties` (esse arquivo vai para o Git).
