"use client";
export default function PrintSectionTable({ title, rows }) {
  return (
    <section className="print-doc__section">
      <div className="print-doc__section-title">{title}</div>
      <table className="print-doc__table">
        <tbody>
          {rows.map((r, idx) => {
            const label = Array.isArray(r) ? r[0] : r.label;
            const value = Array.isArray(r) ? r[1] : r.value;
            return (
              <tr key={idx}>
                <th className="print-doc__th">{label}</th>
                <td className="print-doc__td">{value === null || value === undefined || value === "" ? "-" : value}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
