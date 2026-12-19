import { PartialType } from '@nestjs/mapped-types';
import { CreateRetailPartnerDto } from './create-retail-partner.dto';

export class UpdateRetailPartnerDto extends PartialType(CreateRetailPartnerDto) {}
