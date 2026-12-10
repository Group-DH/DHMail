/**
    * @author Group DH Team
    * @see https://group-dh.com
    * @since 16/11/2026
**/

import { TranslateLoader, TranslationObject } from '@ngx-translate/core';
import { Observable, of } from 'rxjs';
import nl from '../../assets/i18n/nl.json';
import en from '../../assets/i18n/en.json';
import fr from '../../assets/i18n/fr.json';
import de from '../../assets/i18n/de.json';
const BUNDLES: Record<string, TranslationObject> = { nl: nl as TranslationObject, en: en as TranslationObject, fr: fr as TranslationObject, de: de as TranslationObject };
export class StaticTranslateLoader implements TranslateLoader { getTranslation(lang: string): Observable<TranslationObject> { return of(BUNDLES[lang] ?? BUNDLES['en']); } }