import {
  registerDecorator,
  ValidationOptions,
  ValidationArguments,
} from 'class-validator';

export function IsCatalogueOrSubCatalogue(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isCatalogueOrSubCatalogue',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(_value: unknown, args: ValidationArguments) {
          const obj = args.object as { catalogueId?: string; subCatalogueId?: string };
          const hasCatalogue =
            obj.catalogueId != null && String(obj.catalogueId).trim() !== '';
          const hasSubCatalogue =
            obj.subCatalogueId != null &&
            String(obj.subCatalogueId).trim() !== '';
          return hasCatalogue || hasSubCatalogue;
        },
        defaultMessage() {
          return 'At least one of catalogueId or subCatalogueId must be provided';
        },
      },
    });
  };
}
