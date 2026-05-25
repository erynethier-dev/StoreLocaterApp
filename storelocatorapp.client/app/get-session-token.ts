import { SessionToken } from "@shopify/app-bridge/actions";

export function getSessionToken(app) {
  return new Promise((resolve, reject) => {
    const unsubscribe = app.subscribe(SessionToken.Action.RESPOND, (payload) => {
      const sessionToken = payload.sessionToken
      if (sessionToken) {
        resolve(sessionToken);
      } else {
        reject(new Error('No session token received'))
      }

      unsubscribe();
    });

    app.dispatch(SessionToken.request());
  })
}