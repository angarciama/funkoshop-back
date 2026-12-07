export type JwtPayload = {
  sub: string;
  role: string;
};

export type RequestUser = {
  id: string;
  email: string;
  role: string;
};
