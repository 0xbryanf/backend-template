export interface UserRecord {
  user_id: string;
  is_active: boolean;
  last_login: string | null;
  created_by: string;
  created_at: string;
  updated_by: string | null;
  updated_at: string;
  deleted_by: string | null;
  deleted_at: string | null;
}

export interface CredentialRecord {
  credential_id: string;
  user_id: string;
  email: string;
  password_hash: string;
  created_by: string;
  created_at: string;
  updated_by: string | null;
  updated_at: string;
  deleted_by: string | null;
  deleted_at: string | null;
}

export interface UserResponse {
  user_id: string;
  email: string;
  is_active: boolean;
  roles: string[];
}
