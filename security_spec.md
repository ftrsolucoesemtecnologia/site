# Especificação de Segurança — FTR Tecnologia

## 1. Invariantes de Dados
- Apenas a conta Google verificada `ftrsolucoesemtecnologia@gmail.com` (`request.auth.token.email_verified == true`) pode ler, listar, criar, atualizar ou excluir qualquer documento em `/portals/{portalId}` e `/portals/{portalId}/systems/{systemId}`.
- Todo documento de sistema (`/portals/{portalId}/systems/{systemId}`) exige que o documento pai `/portals/{portalId}` exista e pertença ao mesmo `ownerId` (`Master Gate`).
- `ownerId` e `createdAt` são imutáveis após a criação.
- `createdAt` (na criação) e `updatedAt` (na criação e atualização) devem ser exatamente `request.time`.
- IDs de caminho (`portalId`, `systemId`) seguem `^[a-zA-Z0-9_\-]+$` com tamanho máximo de 128 caracteres.
- Chaves extras/desconhecidas ("shadow fields") são rejeitadas tanto em `create` quanto em `update`.
- Nenhuma imagem base64 é armazenada no Firestore (limite de 1MB respeitado).

## 2. Doze Payloads Maliciosos ("Dirty Dozen")
1. **Unauthenticated read/write**: leitura em `/portals/main` sem `request.auth`.
2. **Wrong Google account**: usuário autenticado com `other@gmail.com` tentando ler `/portals/main`.
3. **Unverified email spoof**: `email == 'ftrsolucoesemtecnologia@gmail.com'` com `email_verified == false`.
4. **Shadow field on create**: criação de `/portals/main` contendo campo extra `isAdmin: true`.
5. **Owner spoofing on create**: criação de `/portals/main` com `ownerId: 'outro-uid'`.
6. **Client-forged createdAt**: criação com timestamp do cliente em vez de `request.time`.
7. **Owner mutation on update**: tentativa de alterar `ownerId` em `/portals/main`.
8. **CreatedAt mutation on update**: tentativa de alterar `createdAt`.
9. **Oversized string poisoning**: `companyName` com mais de 120 caracteres ou `url` com mais de 500 caracteres.
10. **Invalid enum value**: `logoSize: 'giant'` ou `previewMode: 'script'`.
11. **ID poisoning**: `systemId` com caracteres especiais (`../admin`) ou mais de 128 caracteres.
12. **Orphaned subcollection write**: criação em `/portals/inexistente/systems/s1` sem documento pai válido.

## 3. Verificação Esperada
Todos os 12 payloads acima devem resultar em `PERMISSION_DENIED` nas regras de `firestore.rules`.
