import { Address, AddressProps } from '../value-objects/address.js';
import { Email } from '../value-objects/email.js';
import { PhoneNumber } from '../value-objects/phone-number.js';
import { Role, RoleValue } from '../value-objects/role.js';
import { UserStatus, UserStatusValue } from '../value-objects/user-status.js';
import {
  VinculationType,
  VinculationTypeValue,
} from '../value-objects/vinculation-type.js';
import {
  AuthenticationError,
  ForbiddenOperationError,
  InvalidStateTransitionError,
  NotFoundError,
  ValidationError,
} from '../exceptions/domain-error.js';

export const MAX_USER_ADDRESSES = 5;

export interface UserData {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  primaryPhone: string | null;
  marketingConsent: boolean;
  marketingConsentUpdatedAt: Date | null;
  passwordHash: string;
  role: RoleValue;
  vinculationType: VinculationTypeValue;
  previousCustomerVinculationType: 'ESTUDIANTE' | 'DOCENTE' | null;
  status: UserStatusValue;
  addresses: AddressProps[];
  createdAt: Date;
  updatedAt: Date;
}

export interface NewUserProps {
  id: string;
  email: Email;
  firstName: string;
  lastName: string;
  primaryPhone?: string;
  marketingConsent?: boolean;
  passwordHash: string;
  vinculationType: VinculationType;
  role?: RoleValue;
  now?: Date;
}

export class User {
  private constructor(private data: UserData) {
    this.assertAddressInvariant();
    this.assertVinculationInvariant();
  }

  static register(props: NewUserProps): User {
    const firstName = props.firstName.trim();
    const lastName = props.lastName.trim();
    if (!firstName || !lastName || !props.passwordHash) {
      throw new ValidationError(
        'First name, last name, and password hash are required',
      );
    }
    const now = props.now ?? new Date();
    const role = props.role ?? Role.customer().value;
    return new User({
      id: props.id,
      email: props.email.value,
      firstName,
      lastName,
      primaryPhone:
        props.primaryPhone === undefined
          ? null
          : PhoneNumber.create(props.primaryPhone).value,
      marketingConsent: props.marketingConsent ?? false,
      marketingConsentUpdatedAt:
        props.marketingConsent === undefined ? null : new Date(now),
      passwordHash: props.passwordHash,
      role,
      vinculationType: props.vinculationType.value,
      previousCustomerVinculationType: null,
      status: UserStatus.pendingVerification().value,
      addresses: [],
      createdAt: now,
      updatedAt: now,
    });
  }

  static reconstitute(
    data: UserData,
    institutionalDomain = 'correounivalle.edu.co',
  ): User {
    return new User({
      ...data,
      email: Email.create(data.email, institutionalDomain).value,
      primaryPhone:
        data.primaryPhone === null
          ? null
          : PhoneNumber.create(data.primaryPhone).value,
      marketingConsent: data.marketingConsent ?? false,
      marketingConsentUpdatedAt: data.marketingConsentUpdatedAt
        ? new Date(data.marketingConsentUpdatedAt)
        : null,
      previousCustomerVinculationType:
        data.previousCustomerVinculationType ?? null,
      role: Role.create(data.role).value,
      vinculationType: VinculationType.create(data.vinculationType).value,
      status: UserStatus.create(data.status).value,
      addresses: data.addresses.map((address) =>
        Address.create(address).toData(),
      ),
    });
  }

  get id(): string {
    return this.data.id;
  }
  get email(): string {
    return this.data.email;
  }
  get firstName(): string {
    return this.data.firstName;
  }
  get lastName(): string {
    return this.data.lastName;
  }
  get primaryPhone(): string | null {
    return this.data.primaryPhone;
  }
  get marketingConsent(): boolean {
    return this.data.marketingConsent;
  }
  get marketingConsentUpdatedAt(): Date | null {
    return this.data.marketingConsentUpdatedAt
      ? new Date(this.data.marketingConsentUpdatedAt)
      : null;
  }
  get passwordHash(): string {
    return this.data.passwordHash;
  }
  get role(): RoleValue {
    return this.data.role;
  }
  get vinculationType(): VinculationTypeValue {
    return this.data.vinculationType;
  }
  get status(): UserStatusValue {
    return this.data.status;
  }
  get addresses(): AddressProps[] {
    return this.data.addresses.map((address) => ({ ...address }));
  }
  get createdAt(): Date {
    return new Date(this.data.createdAt);
  }
  get updatedAt(): Date {
    return new Date(this.data.updatedAt);
  }

  verifyEmail(now = new Date()): void {
    if (this.data.status !== 'PENDING_VERIFICATION') {
      throw new InvalidStateTransitionError(
        'Only users awaiting verification can verify their email',
      );
    }
    this.data.status = 'ACTIVE';
    this.touch(now);
  }

  assertCanLogin(): void {
    if (this.data.status !== 'ACTIVE')
      throw new AuthenticationError('Invalid credentials');
  }

  updateProfile(
    changes: {
      firstName?: string;
      lastName?: string;
      primaryPhone?: string | null;
      marketingConsent?: boolean;
      vinculationType?: VinculationType;
    },
    now = new Date(),
  ): void {
    if (changes.firstName !== undefined) {
      if (!changes.firstName.trim())
        throw new ValidationError('First name cannot be empty');
      this.data.firstName = changes.firstName.trim();
    }
    if (changes.lastName !== undefined) {
      if (!changes.lastName.trim())
        throw new ValidationError('Last name cannot be empty');
      this.data.lastName = changes.lastName.trim();
    }
    if (changes.primaryPhone !== undefined) {
      this.data.primaryPhone =
        changes.primaryPhone === null
          ? null
          : PhoneNumber.create(changes.primaryPhone).value;
    }
    if (changes.vinculationType !== undefined) {
      if (this.data.role === 'ADMIN') {
        throw new ForbiddenOperationError(
          'Administrator vinculation type cannot be changed',
        );
      }
      if (changes.vinculationType.value === 'ADMINISTRATIVO') {
        throw new ValidationError(
          'Customer vinculation type must be ESTUDIANTE or DOCENTE',
        );
      }
      this.data.vinculationType = changes.vinculationType.value;
    }
    if (changes.marketingConsent !== undefined) {
      if (
        changes.marketingConsent !== this.data.marketingConsent ||
        this.data.marketingConsentUpdatedAt === null
      ) {
        this.data.marketingConsentUpdatedAt = new Date(now);
      }
      this.data.marketingConsent = changes.marketingConsent;
    }
    this.touch(now);
  }

  changePassword(passwordHash: string, now = new Date()): void {
    if (!passwordHash) throw new ValidationError('Password hash is required');
    this.data.passwordHash = passwordHash;
    this.touch(now);
  }

  addAddress(address: Address, now = new Date()): void {
    if (this.data.addresses.length >= MAX_USER_ADDRESSES) {
      throw new ValidationError(
        `A user can have at most ${MAX_USER_ADDRESSES} addresses`,
      );
    }
    if (this.data.addresses.some((item) => item.id === address.id)) {
      throw new ValidationError('Address identifier already exists');
    }
    const makeDefault = this.data.addresses.length === 0 || address.isDefault;
    this.data.addresses = [
      ...this.data.addresses.map((item) =>
        Address.create(item)
          .withDefault(makeDefault ? false : item.isDefault)
          .toData(),
      ),
      address.withDefault(makeDefault).toData(),
    ];
    this.touch(now);
  }

  updateAddress(
    id: string,
    changes: Partial<Omit<AddressProps, 'id'>>,
    now = new Date(),
  ): void {
    const index = this.data.addresses.findIndex((address) => address.id === id);
    if (index < 0)
      throw new NotFoundError('Address not found', 'ADDRESS_NOT_FOUND');
    const current = this.data.addresses[index];
    if (!current)
      throw new NotFoundError('Address not found', 'ADDRESS_NOT_FOUND');
    const updated = Address.create({
      id,
      street: changes.street === undefined ? current.street : changes.street,
      city: changes.city === undefined ? current.city : changes.city,
      department:
        changes.department === undefined
          ? current.department
          : changes.department,
      phone: changes.phone === undefined ? current.phone : changes.phone,
      isDefault:
        changes.isDefault === undefined ? current.isDefault : changes.isDefault,
    });
    this.data.addresses[index] = updated.toData();
    if (updated.isDefault) {
      this.makeOnlyAddressDefault(id);
    } else if (current.isDefault) {
      const replacement = this.data.addresses.find(
        (address) => address.id !== id,
      );
      this.makeOnlyAddressDefault(replacement?.id ?? id);
    }
    this.touch(now);
  }

  removeAddress(id: string, now = new Date()): void {
    const existing = this.data.addresses.find((address) => address.id === id);
    if (!existing)
      throw new NotFoundError('Address not found', 'ADDRESS_NOT_FOUND');
    this.data.addresses = this.data.addresses.filter(
      (address) => address.id !== id,
    );
    if (existing.isDefault && this.data.addresses.length > 0) {
      const nextAddress = this.data.addresses[0];
      if (nextAddress) this.makeOnlyAddressDefault(nextAddress.id);
    }
    this.touch(now);
  }

  setDefaultAddress(id: string, now = new Date()): void {
    if (!this.data.addresses.some((address) => address.id === id)) {
      throw new NotFoundError('Address not found', 'ADDRESS_NOT_FOUND');
    }
    this.makeOnlyAddressDefault(id);
    this.touch(now);
  }

  suspend(now = new Date()): void {
    if (this.data.status !== 'ACTIVE') {
      throw new InvalidStateTransitionError(
        'Only active users can be suspended',
      );
    }
    this.data.status = 'SUSPENDED';
    this.touch(now);
  }

  activate(now = new Date()): void {
    if (this.data.status !== 'SUSPENDED') {
      throw new InvalidStateTransitionError(
        'Only suspended users can be activated',
      );
    }
    this.data.status = 'ACTIVE';
    this.touch(now);
  }

  changeRole(
    role: Role,
    actorId: string,
    customerVinculationType?: 'ESTUDIANTE' | 'DOCENTE',
    now = new Date(),
  ): void {
    if (actorId === this.data.id && role.value !== 'ADMIN') {
      throw new ForbiddenOperationError(
        'An administrator cannot remove their own administrator role',
      );
    }

    if (role.value === this.data.role) {
      if (role.value === 'ADMIN' && customerVinculationType !== undefined) {
        throw new ValidationError(
          'An administrator cannot have a customer vinculation type',
        );
      }
      if (role.value === 'CUSTOMER' && customerVinculationType !== undefined) {
        this.data.vinculationType = customerVinculationType;
      }
      this.touch(now);
      return;
    }

    if (role.value === 'ADMIN') {
      if (customerVinculationType !== undefined) {
        throw new ValidationError(
          'A customer vinculation type cannot be provided when assigning the ADMIN role',
        );
      }
      this.data.previousCustomerVinculationType =
        this.data.vinculationType as 'ESTUDIANTE' | 'DOCENTE';
      this.data.vinculationType = 'ADMINISTRATIVO';
    } else {
      const restoredVinculation =
        this.data.previousCustomerVinculationType ?? customerVinculationType;
      if (!restoredVinculation) {
        throw new ValidationError(
          'A customer vinculation type must be selected when this administrator has no previous customer vinculation',
        );
      }
      this.data.vinculationType = restoredVinculation;
      this.data.previousCustomerVinculationType = null;
    }

    this.data.role = role.value;
    this.touch(now);
  }

  suspendBy(actorId: string, now = new Date()): void {
    if (actorId === this.data.id)
      throw new ForbiddenOperationError(
        'An administrator cannot suspend themselves',
      );
    this.suspend(now);
  }

  toData(): UserData {
    return {
      ...this.data,
      addresses: this.data.addresses.map((address) => ({ ...address })),
      createdAt: new Date(this.data.createdAt),
      updatedAt: new Date(this.data.updatedAt),
      marketingConsentUpdatedAt: this.data.marketingConsentUpdatedAt
        ? new Date(this.data.marketingConsentUpdatedAt)
        : null,
    };
  }

  toProfile(): Omit<UserData, 'passwordHash'> {
    const { passwordHash: _passwordHash, ...profile } = this.toData();
    return profile;
  }

  private makeOnlyAddressDefault(id: string): void {
    this.data.addresses = this.data.addresses.map((address) =>
      Address.create(address)
        .withDefault(address.id === id)
        .toData(),
    );
  }

  private assertAddressInvariant(): void {
    if (this.data.addresses.length > MAX_USER_ADDRESSES) {
      throw new ValidationError(
        `A user can have at most ${MAX_USER_ADDRESSES} addresses`,
      );
    }
    const defaults = this.data.addresses.filter((address) => address.isDefault);
    if (
      defaults.length > 1 ||
      (this.data.addresses.length > 0 && defaults.length !== 1)
    ) {
      throw new ValidationError(
        'A user must have exactly one default address when addresses exist',
      );
    }
  }

  private assertVinculationInvariant(): void {
    if (
      this.data.role === 'ADMIN' &&
      this.data.vinculationType !== 'ADMINISTRATIVO'
    ) {
      throw new ValidationError(
        'Administrators must have ADMINISTRATIVO vinculation type',
      );
    }
    if (
      this.data.role === 'CUSTOMER' &&
      !['ESTUDIANTE', 'DOCENTE'].includes(this.data.vinculationType)
    ) {
      throw new ValidationError(
        'Customers must have ESTUDIANTE or DOCENTE vinculation type',
      );
    }
    if (
      this.data.previousCustomerVinculationType !== null &&
      !['ESTUDIANTE', 'DOCENTE'].includes(
        this.data.previousCustomerVinculationType,
      )
    ) {
      throw new ValidationError(
        'Previous customer vinculation type must be ESTUDIANTE or DOCENTE',
      );
    }
  }

  private touch(now: Date): void {
    this.data.updatedAt = now;
  }
}
