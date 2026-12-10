import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Collapse from '@mui/material/Collapse'
import RadioGroup from '@mui/material/RadioGroup'
import FormControl from '@mui/material/FormControl'
import FormHelperText from '@mui/material/FormHelperText'
import FormLabel from '@mui/material/FormLabel'
import { visuallyHidden } from '@mui/utils'
import { Check, ChevronDown } from 'lucide-react'

import { formatAmount } from '@/domain/money'
import { TARIFF, totalForPlan } from '@/domain/pricing'
import { PLANS, type PlanId } from '@/domain/types'
import { messages } from '@/shared/i18n/messages'
import { LINE_HEIGHT_PROSE, featureSurface } from '@/shared/theme/tokens'
import { RadioCard } from '@/shared/components/RadioCard'
import { useFocusOnReject } from '../useFocusOnReject'
import { useOffer, useOfferDispatch } from '../state/OfferProvider'
import { ExtrasStep } from './ExtrasStep'
import { toOfferInput } from '../state/offerReducer'

const t = messages.cover

/** Standard pokriva prve tri stavke; Premium sve. */
const STANDARD_ROW_COUNT = 3

const PLAN_FIELD_ID = 'field-plan'
const PLAN_ERROR_ID = 'plan-error'

export function CoverStep() {
  const { state } = useOffer()
  const dispatch = useOfferDispatch()
  const input = toOfferInput(state)

  // Ista pravila kao kod polja ugovarača: greška se pokazuje tek posle pokušaja
  // da se ide dalje, ne čim se korak otvori.
  const planError = state.showErrors && state.plan === null
  useFocusOnReject(planError ? `#${PLAN_FIELD_ID}` : null)

  return (
    <Stack spacing={2.5}>
      {/*
        Naslov postoji i iznad dodatnih pokrića, a nedostajao je iznad paketa —
        korak je počinjao karticama bez pitanja na koje odgovaraju.
      */}
      <Typography variant="h2">{t.title}</Typography>

      <FormControl error={planError} id={PLAN_FIELD_ID}>
        <FormLabel id="plan-label" sx={visuallyHidden}>
          {t.planGroupLabel}
        </FormLabel>
        <RadioGroup
          aria-labelledby="plan-label"
          // `FormControl` sam povezuje poruku samo sa poljima za unos; grupa
          // radio dugmadi mora da je pokaže izričito.
          {...(planError ? { 'aria-describedby': PLAN_ERROR_ID } : {})}
          value={state.plan}
          onChange={(_, value) => dispatch({ type: 'setPlan', plan: value as PlanId })}
          sx={{ gap: 1.5 }}
        >
          {PLANS.map((plan) => {
            const selected = state.plan === plan
            const expanded = state.expandedPlan === plan
            const detailsId = `plan-${plan}-details`
            /*
              Premium nosi akcentni gradijent, isti kao izdata polisa. Pošto je
              podloga akcentna, izbor ne može da se prepozna po boji okvira —
              zato svaka izabrana kartica nosi i oznaku „Izabrano".
            */
            const premium = plan === 'premium'

            return (
              // Kartica i traka „Vidi sve" dele isti okvir — u prototipu su
              // jedna celina, pa okvir mora da stoji ovde, a ne na kartici.
              <Box
                key={plan}
                sx={(theme) => ({
                  borderRadius: `${theme.radius.panel}px`,
                  border: '1.5px solid',
                  // Beo okvir na akcentnoj podlozi; akcentni na beloj kartici.
                  borderColor: selected
                    ? premium
                      ? 'rgba(255,255,255,.85)'
                      : 'primary.main'
                    : premium
                      ? 'transparent'
                      : 'line.strong',
                  bgcolor: 'background.paper',
                  boxShadow: selected ? theme.layer.selected : theme.layer.card,
                  overflow: 'hidden',
                  transition: 'all .22s ease',
                  ...(premium && { color: featureSurface.fg, background: featureSurface.bg }),
                })}
              >
                <Box sx={{ p: 2.25 }}>
                  <RadioCard
                    value={plan}
                    selected={selected}
                    dotPlacement="start"
                    bordered={false}
                    onColor={premium}
                  >
                    <Stack spacing={1.5}>
                      <Stack direction="row" sx={{ alignItems: 'flex-start', gap: 1.5 }}>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="h3">{t.plans[plan].name}</Typography>
                          {/*
                            Osigurana suma je glavni razlog zbog kog se bira
                            skuplji paket — iznos je istaknut, oznaka ostaje tiha.
                          */}
                          <Typography
                            variant="subtitle1"
                            sx={{ color: premium ? 'inherit' : 'ink.4', fontWeight: 400 }}
                          >
                            {t.sumInsuredLabel}{' '}
                            <Box
                              component="span"
                              sx={{
                                // Naglasak debljinom, ne akcentom — akcenat je
                                // rezervisan za stanje izbora.
                                fontWeight: 700,
                                color: premium ? 'inherit' : 'text.primary',
                                // „150.000" i „EUR" u dva reda čitaju se kao dva podatka.
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {TARIFF.sumInsuredEur[plan].toLocaleString('sr-RS')} EUR
                            </Box>
                          </Typography>
                        </Box>
                        {/*
                          Iznos i valuta u istom redu, a oznaka izbora ispod
                          cene — tako kartica ne raste u visinu kad se izabere.
                        */}
                        <Stack sx={{ alignItems: 'flex-end', gap: 0.5, flex: 'none' }}>
                          <Stack direction="row" sx={{ alignItems: 'baseline', gap: 0.625 }}>
                            <Typography variant="amountMd">
                              {formatAmount(totalForPlan(input, plan))}
                            </Typography>
                            <Typography
                              variant="caption"
                              sx={{
                                color: premium ? 'inherit' : 'ink.4',
                                opacity: premium ? 0.8 : 1,
                              }}
                            >
                              {messages.app.currency}
                            </Typography>
                          </Stack>

                          {/*
                            Izbor se ne saopštava samo bojom — na akcentnoj
                            podlozi Premiuma akcentni okvir se ionako ne vidi,
                            a i pristupačnost traži znak nezavisan od boje.
                          */}
                          {selected && (
                            <Stack
                              direction="row"
                              component="span"
                              sx={{
                                alignItems: 'center',
                                gap: 0.5,
                                px: 0.875,
                                py: 0.25,
                                borderRadius: '999px',
                                whiteSpace: 'nowrap',
                                bgcolor: premium ? 'rgba(255,255,255,.18)' : 'tint.bg',
                                color: premium ? 'inherit' : 'primary.main',
                              }}
                            >
                              <Check size={11} strokeWidth={3} />
                              <Typography
                                variant="caption"
                                sx={{ fontWeight: 700, letterSpacing: '0.03em' }}
                              >
                                {t.selectedBadge}
                              </Typography>
                            </Stack>
                          )}
                        </Stack>
                      </Stack>

                      <Stack spacing={0.875}>
                        {t.plans[plan].highlights.map((highlight) => (
                          <Stack
                            key={highlight}
                            direction="row"
                            sx={{ alignItems: 'center', gap: 1.125 }}
                          >
                            <Box
                              aria-hidden
                              sx={{
                                width: 5,
                                height: 5,
                                borderRadius: '999px',
                                flex: 'none',
                                bgcolor: premium ? 'currentColor' : 'primary.main',
                                opacity: premium ? 0.75 : 1,
                              }}
                            />
                            <Typography
                              variant="body2"
                              sx={{ color: premium ? 'inherit' : 'text.secondary' }}
                            >
                              {highlight}
                            </Typography>
                          </Stack>
                        ))}
                      </Stack>
                    </Stack>
                  </RadioCard>
                </Box>

                <Button
                  fullWidth
                  onClick={() => dispatch({ type: 'toggleExpandedPlan', plan })}
                  aria-expanded={expanded}
                  aria-controls={detailsId}
                  endIcon={
                    <ChevronDown
                      size={15}
                      style={{
                        transition: 'transform .25s ease',
                        transform: expanded ? 'rotate(180deg)' : 'none',
                      }}
                    />
                  }
                  sx={{
                    justifyContent: 'space-between',
                    py: 1.625,
                    px: 2.25,
                    borderRadius: 0,
                    borderTop: '1px solid',
                    fontSize: 13,
                    // Na gradijentu traka mora biti providna, ne siva.
                    borderColor: premium ? 'rgba(255,255,255,.2)' : 'line.soft',
                    bgcolor: premium ? 'rgba(255,255,255,.1)' : 'surfaceSubtle',
                    color: premium ? '#FFFFFF' : 'ink.3',
                    '&:hover': { bgcolor: premium ? 'rgba(255,255,255,.16)' : 'surfaceSubtle' },
                  }}
                >
                  {expanded ? t.hideDetails : t.showDetails}
                </Button>

                <Collapse in={expanded} unmountOnExit>
                  <Box id={detailsId} sx={{ px: 2.25, pt: 0.5, pb: 2.25 }}>
                    {t.coverageRows.map((label, i) => {
                      const included = plan === 'premium' || i < STANDARD_ROW_COUNT
                      return (
                        <Stack
                          key={label}
                          direction="row"
                          sx={{
                            alignItems: 'center',
                            gap: 1.5,
                            py: 1.375,
                            borderBottom: '1px solid',
                            borderColor: premium ? 'rgba(255,255,255,.16)' : 'line.soft',
                          }}
                        >
                          <Typography
                            variant="body2"
                            sx={{
                              flex: 1,
                              color: premium ? 'inherit' : included ? 'text.secondary' : 'ink.5',
                              opacity: premium && !included ? 0.55 : 1,
                            }}
                          >
                            {label}
                          </Typography>
                          <Typography
                            variant="subtitle2"
                            sx={{
                              color: premium ? 'inherit' : included ? 'primary.main' : 'ink.5',
                              opacity: premium && !included ? 0.55 : 1,
                            }}
                          >
                            {included ? t.included : t.notIncluded}
                          </Typography>
                        </Stack>
                      )
                    })}
                  </Box>
                </Collapse>
              </Box>
            )
          })}
        </RadioGroup>
        {planError && (
          <FormHelperText
            id={PLAN_ERROR_ID}
            sx={(theme) => ({
              mt: 1.25,
              animation: `drop .24s ${theme.easing.standard} both`,
            })}
          >
            {t.planRequired}
          </FormHelperText>
        )}
      </FormControl>

      <Stack
        direction="row"
        sx={(theme) => ({
          alignItems: 'center',
          gap: 1.25,
          px: 1.75,
          py: 1.5,
          bgcolor: 'tint.bg',
          borderRadius: `${theme.radius.field}px`,
        })}
      >
        <Box
          aria-hidden
          sx={{ width: 6, height: 6, borderRadius: '999px', bgcolor: 'primary.main', flex: 'none' }}
        />
        <Typography
          variant="subtitle2"
          sx={{ color: 'tint.text', fontWeight: 400, lineHeight: LINE_HEIGHT_PROSE }}
        >
          {t.discountNote}
        </Typography>
      </Stack>

      {/* Dodatna pokrića dele korak sa nivoom — oba su „Obračun premije". */}
      <Stack spacing={2} sx={{ pt: 2 }}>
        <Typography variant="h2">{messages.extras.title}</Typography>
        <ExtrasStep />
      </Stack>
    </Stack>
  )
}
