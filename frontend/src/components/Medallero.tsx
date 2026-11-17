interface Props { oro: number; plata: number; bronce: number }

export default function Medallero({ oro, plata, bronce }: Props) {
  const items: [string, string, number][] = [['oro', 'Oro', oro], ['plata', 'Plata', plata], ['bronce', 'Bronce', bronce]]
  return (
    <div className="medallero">
      {items.map(([clase, nombre, n]) => (
        <div className={'med ' + clase} key={clase}>
          <i className="bi bi-award-fill" /><b>{n}</b><small>{nombre}</small>
        </div>
      ))}
    </div>
  )
}