import { Controller, Get, Header, SetMetadata } from '@nestjs/common';
import { PUBLIC_ROUTE } from './catalogue.js';
import { KIT_FINDER_DEFINITION } from './kit-finder-definition.js';

/**
 * Kit finder (relay/APP_STRUCTURE_PLAN.md). Public and read-only: returns the
 * current published questionnaire definition. The app scores answers on the
 * device; no answers are sent here. Saving a result to an account is a later,
 * consented `POST /v1/me/kit-finder-results`.
 */
@SetMetadata(PUBLIC_ROUTE, true)
@Controller('v1/kit-finder')
export class KitFinderController {
  @Get()
  @Header('Cache-Control', 'public, max-age=300')
  definition() {
    return KIT_FINDER_DEFINITION;
  }
}
