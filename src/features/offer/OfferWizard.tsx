import { useCallback, useRef } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Check, Phone } from 'lucide-react'

import { messages } from '@/shared/i18n/messages'
import { CardForm } from '@/features/payment/CardForm'
import { PaymentSheet } from '@/features/payment/PaymentSheet'
import { RedirectProgress } from '@/features/payment/RedirectProgress'
import { TransferSlipView } from '@/features/payment/TransferSlipView'
import { usePaymentFlow } from '@/features/payment/usePaymentFlow'

import { DesktopHeader, MobileHeader } from './WizardHeader'
import { StickyFooterCta } from './StickyFooterCta'
import { SummaryAside } from './SummaryAside'
import { BasicsStep } from './steps/BasicsStep'
import { CoverStep } from './steps/CoverStep'
import { DetailsStep } from './steps/DetailsStep'
import { PayStep } from './steps/PayStep'
import { DoneStep } from './steps/DoneStep'
import { useEmbed } from '@/shared/embed/embedContext'
import { EMBED_CHANNEL } from '@/shared/embed/protocol'
import { useOffer, useOfferDispatch } from './state/OfferProvider'
import { planName } from './summary'
import { useWizardNavigation } from './useWizardNavigation'
import { useQuote } from './useQuote'
import type { StepGate, StepGateRef } from './stepGate'
import { LAST_STEP_INDEX, phaseOf } from './state/steps'

export function OfferWizard() {
  const { state, step, offer } = useOffer()
  const dispatch = useOfferDispatch()
  const payment = usePaymentFlow()
  const { embedded, send } = useEmbed()

  const requestPayment = useCallback(() => {
    void payment.start({
      method: state.paymentMethod,
      amount: offer.total,
      payerName: `${state.holder.name} ${state.holder.surname}`.trim(),
      payerEmail: state.holder.email,
      description: `Putno osiguranje ${planName(state.plan)}`,
    })
  }, [payment, state, offer.total])

  /*
    Korak sa podacima ugovarača drži svoje stanje u React Hook Form-u, pa
    čarobnjak nema šta da pročita — umesto toga ekran ovde ostavlja svoju
    proveru. Vidi `stepGate.ts`.
  */
  const stepGate = useRef<StepGate | null>(null)
  // „Izračunajte premiju" čeka servis — vidi `useQuote`.
  const quote = useQuote()
  const { cta, goNext, goBack } = useWizardNavigation(requestPayment, stepGate, quote)

  const finishFlow = useCallback(() => {
    const policyNumber = `PO-${new Date().getFullYear()}-000000`
    payment.setPolicyNumber((current) => current ?? policyNumber)
    payment.close()
    dispatch({ type: 'goToStep', index: LAST_STEP_INDEX })
    // Domaćin (Webis, webshop, eVP) time zna da može da zatvori prozor.
    send({ type: `${EMBED_CHANNEL}:completed`, policyNumber })
  }, [payment, dispatch, send])

  // Naslova po koraku nema — ime koraka već stoji u traci napretka, a pitanja
  // unutar koraka nose sopstvene naslove sekcija.
  const isDone = step === 'done'

  /*
    Cena se nigde ne prikazuje dok nivo pokrića nije izabran — inače bi telefon
    tvrdio iznos koji bočni sažetak na širem ekranu skriva, i to iznos izračunat
    iz paketa koji korisnik nije birao.
  */
  const hasPrice = state.plan !== null
  // Cena u zaglavlju smeta na ekranima gde je već istaknuta u sadržaju.
  const showHeaderPrice = hasPrice && !isDone && step !== 'pay' && step !== 'cover'
  const showFooterPrice = hasPrice && step === 'cover'

  return (
    <Box
      sx={{
        /*
          U `iframe`-u visina mora da prati sadržaj. `100dvh` bi se odnosio na
          okvir koji domaćin podešava prema visini koju mu mi javimo — svaki
          izveštaj bi povećao okvir, pa i naš `100dvh`, u beskraj.
        */
        minHeight: embedded ? 'auto' : '100dvh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.default',
        width: '100%',
        mx: 'auto',
        maxWidth: { xs: 560, md: 'none' },
      }}
    >
      {state.resumed && (
        <Alert
          severity="info"
          icon={false}
          action={
            <Stack direction="row" sx={{ gap: 0.5, whiteSpace: 'nowrap' }}>
              <Button size="small" onClick={() => dispatch({ type: 'dismissResume' })}>
                {messages.resume.dismiss}
              </Button>
              <Button
                size="small"
                onClick={() => dispatch({ type: 'restart' })}
                sx={{ color: 'ink.4' }}
              >
                {messages.resume.restart}
              </Button>
            </Stack>
          }
          sx={(theme) => ({
            borderRadius: 0,
            bgcolor: 'tint.bg',
            color: 'tint.text',
            borderBottom: '1px solid',
            borderColor: 'tint.line',
            animation: `drop .3s ${theme.easing.standard} both`,
            /*
              Na telefonu poruka i dva dugmeta ne staju u red: tekst se gurao u
              uzan stubac, a „Počnite iznova" se lomilo na dva reda. Dugmad zato
              silaze ispod poruke; na širem ekranu ostaju desno.
            */
            flexWrap: { xs: 'wrap', sm: 'nowrap' },
            '& .MuiAlert-message': { pb: { xs: 0, sm: 1 } },
            '& .MuiAlert-action': {
              alignItems: 'center',
              pt: 0,
              ml: { xs: -0.75, sm: 'auto' },
              pl: { xs: 0, sm: 2 },
            },
          })}
        >
          {messages.resume.text}
        </Alert>
      )}

      <MobileHeader showPrice={showHeaderPrice} />
      <DesktopHeader />

      <Stack
        spacing={2.5}
        sx={{
          flex: 1,
          width: '100%',
          mx: 'auto',
          px: { xs: 2.5, md: 4 },
          pt: { xs: 1.5, md: 3 },
          pb: { xs: 3.5, md: 9 },
          maxWidth: { xs: 'none', md: 1120 },
        }}
      >
        <Box
          sx={{
            display: 'grid',
            alignItems: 'start',
            justifyContent: 'center',
            gap: { xs: 0, md: 3.75 },
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr)',
              md: isDone ? 'minmax(0, 620px)' : 'minmax(0, 1fr) 344px',
            },
          }}
        >
          <Box
            key={step}
            sx={(theme) => ({
              minWidth: 0,
              animation: `${state.direction < 0 ? 'inBack' : 'inFwd'} .34s ${theme.easing.enter} both`,
            })}
          >
            <StepContent step={step} policyNumber={payment.policyNumber} gateRef={stepGate} />
          </Box>

          {!isDone && (
            /*
              `alignSelf: 'stretch'` je uslov da lepljivi sažetak uopšte radi.
              Mreža ima `alignItems: 'start'`, pa bi ovaj omotač bio visok tačno
              koliko i sažetak — `position: sticky` tada nema kuda da putuje i
              odlazi sa sadržajem. Razvučen omotač mu daje visinu duže kolone.
            */
            <Box sx={{ display: { xs: 'none', md: 'block' }, alignSelf: 'stretch' }}>
              <SummaryAside cta={cta} onNext={goNext} onBack={goBack} />
            </Box>
          )}
        </Box>

        {/*
          Na telefonu nema bočnog sažetka, pa poverenje i kontakt stoje ispod
          sadržaja na oba koraka ponude. Korak 2 je ranije imao sopstvenu karticu
          sa istim stavkama, drugačijeg izgleda, koja se na desktopu ponavljala
          pored sažetka.
        */}
        {phaseOf(state.stepIndex) <= 1 && <TrustStrip />}
      </Stack>

      {!isDone && (
        <StickyFooterCta cta={cta} showPrice={showFooterPrice} onNext={goNext} onBack={goBack} />
      )}

      <PaymentSheet
        open={payment.sheet !== null}
        title={sheetTitle(payment.sheet)}
        dismissible={payment.sheet !== 'redirect'}
        onClose={payment.close}
      >
        {payment.sheet === 'card' && (
          <CardForm
            amount={offer.total}
            onSubmit={(card) => {
              void payment.payWithCard(card).then((outcome) => {
                if (outcome?.status === 'succeeded') {
                  dispatch({ type: 'goToStep', index: LAST_STEP_INDEX })
                }
              })
            }}
          />
        )}
        {payment.sheet === 'redirect' && <RedirectProgress stage={payment.stage} />}
        {payment.sheet === 'slip' && payment.slip && (
          <TransferSlipView
            slip={payment.slip}
            payerName={`${state.holder.name} ${state.holder.surname}`.trim()}
            planName={planName(state.plan)}
            onFinish={finishFlow}
          />
        )}
      </PaymentSheet>
    </Box>
  )
}

function StepContent({
  step,
  policyNumber,
  gateRef,
}: {
  step: string
  policyNumber: string | null
  gateRef: StepGateRef
}) {
  switch (step) {
    case 'basics':
      return <BasicsStep />
    case 'cover':
      return <CoverStep />
    case 'details':
      return <DetailsStep gateRef={gateRef} />
    case 'pay':
      return <PayStep />
    case 'done':
      return <DoneStep policyNumber={policyNumber ?? '—'} />
    default:
      return null
  }
}

/** Poverenje i kontakt — samo na telefonu, na koracima ponude (1 i 2). */
function TrustStrip() {
  return (
    <Stack spacing={1.75} sx={{ mt: 'auto', pt: 4, display: { xs: 'flex', md: 'none' } }}>
      <Box sx={{ height: 1, bgcolor: 'line.strong' }} />
      <Stack spacing={1.375}>
        {messages.trust.map((item) => (
          <Stack key={item} direction="row" sx={{ alignItems: 'center', gap: 1.25 }}>
            <Box aria-hidden sx={{ color: 'tint.line', display: 'flex' }}>
              <Check size={13} strokeWidth={2.6} />
            </Box>
            <Typography variant="subtitle2" sx={{ color: 'ink.4', fontWeight: 400 }}>
              {item}
            </Typography>
          </Stack>
        ))}
      </Stack>

      <Paper
        component={Link}
        href={`tel:${messages.app.assistancePhone.replace(/\s/g, '')}`}
        sx={(theme) => ({
          display: 'flex',
          alignItems: 'center',
          gap: 1.25,
          px: 1.75,
          py: 1.5,
          borderRadius: `${theme.radius.field}px`,
          color: 'text.primary',
        })}
      >
        <Box
          aria-hidden
          sx={{
            width: 28,
            height: 28,
            borderRadius: '999px',
            bgcolor: 'tint.bg',
            color: 'primary.main',
            display: 'grid',
            placeItems: 'center',
            flex: 'none',
          }}
        >
          <Phone size={14} strokeWidth={2} />
        </Box>
        <Box sx={{ flex: 1 }}>
          <Typography variant="subtitle2">{messages.app.assistanceLabel}</Typography>
          <Typography variant="caption" sx={{ color: 'ink.4', display: 'block' }}>
            {messages.app.assistancePhone} · {messages.app.assistanceNote}
          </Typography>
        </Box>
      </Paper>
    </Stack>
  )
}

function sheetTitle(kind: string | null): string {
  if (kind === 'slip') return messages.sheet.slip.title
  if (kind === 'redirect') return messages.sheet.redirect.title
  return messages.sheet.card.title
}
