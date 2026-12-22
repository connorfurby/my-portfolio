import LastTrain from "./LastTrain"
// Between two rides: the bus goes by while the city changes behind it.
export default function Interlude({
  title,
  line,
}: {
  title: string
  line: string
}) {
  return (
    <div className="interlude">
      <p>
        <b>{title}</b>
        <span>{line}</span>
      </p>
      <LastTrain />
    </div>
  )
}
