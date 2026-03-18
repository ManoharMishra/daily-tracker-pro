declare module 'passport-jwt' {
  export class Strategy {
    constructor(options: any, verify: (payload: any, done: (err: any, user?: any) => void) => void);
  }
  export const ExtractJwt: {
    fromAuthHeaderAsBearerToken(): (req: any) => string | null;
  };
}
