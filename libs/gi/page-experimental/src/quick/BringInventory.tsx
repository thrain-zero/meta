import {
  useDataManagerKeys,
  useDataManagerValues,
} from '@genshin-optimizer/common/database-ui'
import {
  ContentPasteIcon,
  UploadFileIcon,
} from '@genshin-optimizer/common/svgicons'
import { ModalWrapper } from '@genshin-optimizer/common/ui'
import { DatabaseContext } from '@genshin-optimizer/gi/db-ui'
import { AddEverythingButton, UploadCard } from '@genshin-optimizer/gi/ui'
import { Alert, Box, Button } from '@mui/material'
import { useContext, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

/**
 * The ways to fill an inventory, only for players who haven't yet: artifacts
 * and characters with weapons each on their own. They open above the window,
 * so the team stays as it is.
 */
export function BringInventory() {
  const { t } = useTranslation('shell')
  const { databases, database } = useContext(DatabaseContext)
  const [importing, setImporting] = useState<'file' | 'text'>()
  const [message, setMessage] = useState('')
  const noArtifacts = !useDataManagerValues(database.arts).length
  // Choosing a member already adds the character, but never a weapon
  const noCharacters = !useDataManagerKeys(database.chars).length
  const noWeapons = !useDataManagerValues(database.weapons).length
  const addAll = noCharacters || noWeapons
  const close = () => setImporting(undefined)

  return (
    <>
      <ModalWrapper
        open={!!importing}
        onClose={close}
        containerProps={{ maxWidth: 'sm' }}
      >
        <UploadCard
          index={Math.max(0, databases.indexOf(database))}
          startPasting={importing === 'text'}
          onClose={close}
          onReplace={() => {
            close()
            setMessage(t('import.done'))
          }}
        />
      </ModalWrapper>
      {message && (
        <Alert severity="success" sx={{ mt: 2 }} onClose={() => setMessage('')}>
          {message}
        </Alert>
      )}
      {(noArtifacts || addAll) && (
        <Alert
          data-tour="bring"
          severity="info"
          sx={{
            mt: 2,
            alignItems: 'flex-start',
            '& .MuiAlert-message': { flexGrow: 1, minWidth: 0 },
          }}
        >
          {t(
            noArtifacts
              ? 'experimental.quick.noArtifacts'
              : 'experimental.quick.noCharacters'
          )}
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              flexWrap: 'wrap',
              gap: 1,
              mt: 1.25,
            }}
          >
            {noArtifacts && (
              <>
                <Button component={Link} to="/scanner" color="accent">
                  {t('experimental.quick.scan')}
                </Button>
                <Button
                  startIcon={<UploadFileIcon />}
                  onClick={() => setImporting('file')}
                >
                  {t('experimental.quick.upload')}
                </Button>
                <Button
                  startIcon={<ContentPasteIcon />}
                  onClick={() => setImporting('text')}
                >
                  {t('experimental.quick.paste')}
                </Button>
              </>
            )}
            {addAll && (
              <AddEverythingButton
                onAdded={(added) =>
                  setMessage(
                    t('everything.done', {
                      characters: t('everything.characters', {
                        count: added.characters,
                      }),
                      weapons: t('everything.weapons', {
                        count: added.weapons,
                      }),
                    })
                  )
                }
              />
            )}
          </Box>
        </Alert>
      )}
    </>
  )
}
