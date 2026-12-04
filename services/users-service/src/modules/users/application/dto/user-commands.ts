import { AddressProps } from '../../domain/value-objects/address.js';
import { RoleValue } from '../../domain/value-objects/role.js';

export type CustomerVinculationType = 'ESTUDIANTE' | 'DOCENTE';

export interface RegisterUserCommand {
  email: string;
  firstName: string;
  lastName: string;
  primaryPhone?: string;
  marketingConsent?: boolean;
  password: string;
  vinculationType: CustomerVinculationType;
}

export interface UpdateProfileCommand {
  firstName?: string;
  lastName?: string;
  primaryPhone?: string | null;
  marketingConsent?: boolean;
  vinculationType?: CustomerVinculationType;
}

export type AddAddressCommand = Omit<AddressProps, 'id' | 'isDefault'> & {
  isDefault?: boolean;
};
export type UpdateAddressCommand = Partial<Omit<AddressProps, 'id'>>;
export type ChangeRoleCommand = {
  userId: string;
  actorId: string;
  actorRole: RoleValue;
  role: RoleValue;
  vinculationType?: CustomerVinculationType;
};
