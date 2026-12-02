import { useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

export interface CampoForm {
  nome: string
  label: string
  tipo?: 'text' | 'date' | 'textarea' | 'number' | 'select'
  obrigatorio?: boolean
  placeholder?: string
  opcoes?: { value: string; label: string }[]
}

interface Props {
  campos: CampoForm[]
  valores: Record<string, string>
  onSalvar: (valores: Record<string, string>) => Promise<void> | void
  onCancelar: () => void
}

export default function GenericForm({ campos, valores, onSalvar, onCancelar }: Props) {
  const schema = useMemo(
    () =>
      z.object(
        Object.fromEntries(
          campos.map((campo) => [
            campo.nome,
            campo.obrigatorio
              ? z.string().min(1, `${campo.label} é obrigatório.`)
              : z.string(),
          ]),
        ),
      ),
    [campos],
  )

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Record<string, string>>({
    resolver: zodResolver(schema) as never,
    defaultValues: valores,
  })

  useEffect(() => {
    reset(valores)
  }, [reset, valores])

  return (
    <form
      onSubmit={handleSubmit(async (dados) => {
        await onSalvar(dados)
      })}
      className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {campos.map((campo) => (
          <div key={campo.nome} className={campo.tipo === 'textarea' ? 'sm:col-span-2' : ''}>
            <label className="label" htmlFor={campo.nome}>
              {campo.label}
              {campo.obrigatorio && <span className="ml-1 text-red-500">*</span>}
            </label>
            {campo.tipo === 'select' ? (
              <select id={campo.nome} className="input" {...register(campo.nome)}>
                <option value="">Selecione...</option>
                {campo.opcoes?.map((opcao) => (
                  <option key={opcao.value} value={opcao.value}>
                    {opcao.label}
                  </option>
                ))}
              </select>
            ) : campo.tipo === 'textarea' ? (
              <textarea
                id={campo.nome}
                className="input min-h-[80px] resize-y"
                placeholder={campo.placeholder}
                {...register(campo.nome)}
              />
            ) : (
              <input
                id={campo.nome}
                type={campo.tipo ?? 'text'}
                className="input"
                placeholder={campo.placeholder}
                {...register(campo.nome)}
              />
            )}
            {errors[campo.nome] && (
              <p className="mt-1 text-xs text-red-600">{errors[campo.nome]?.message}</p>
            )}
          </div>
        ))}
      </div>
      <div className="mt-4 flex gap-2">
        <button type="submit" className="btn-primary" disabled={isSubmitting}>
          Salvar
        </button>
        <button type="button" className="btn-secondary" onClick={onCancelar}>
          Cancelar
        </button>
      </div>
    </form>
  )
}
