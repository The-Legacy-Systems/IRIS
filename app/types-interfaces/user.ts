// src\types-interfaces\user.ts

export type User = {
    id: string; 
    email: string;
    name: string;
    picture: string;
    view_data_allowed: boolean;
    manage_data_allowed: boolean;
    instance_url?: string;
};

export type UserContextType = {
    user: User | null;
    setUser: (user: User) => void;
    clearUser: () => void;
};

export type UserUpdate = {
  google_id?: string;
  email: string;
  name: string;
  picture: string;
  access_token: string;
  refresh_token: string;
  expires_in: number;
  drive_connected?: boolean;
  calendar_connected?: boolean;
  gmail_connected?: boolean;
};
