interface OdontogramProps {
  selectedTeeth: string[];
  onToggleTooth: (fdi: string) => void;
  onClear?: () => void;
}

const UPPER_RIGHT = ['18', '17', '16', '15', '14', '13', '12', '11'];
const UPPER_LEFT = ['21', '22', '23', '24', '25', '26', '27', '28'];
const LOWER_RIGHT = ['48', '47', '46', '45', '44', '43', '42', '41'];
const LOWER_LEFT = ['31', '32', '33', '34', '35', '36', '37', '38'];

export default function Odontogram({ selectedTeeth, onToggleTooth, onClear }: OdontogramProps) {
  const renderRow = (left: string[], right: string[], label: string) => (
    <div>
      <div
        style={{
          fontFamily: 'var(--mono)',
          fontSize: '9px',
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          color: 'var(--muted)',
          marginBottom: '4px',
        }}
      >
        {label}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(16, minmax(0, 1fr))', gap: '3px' }}>
        {[...left, ...right].map((fdi, idx) => {
          const active = selectedTeeth.includes(fdi);
          return (
            <button
              key={fdi}
              type="button"
              onClick={() => onToggleTooth(fdi)}
              title={`FDI Tooth #${fdi}`}
              aria-pressed={active}
              style={{
                padding: '6px 0',
                border: '1px solid ' + (active ? 'var(--red)' : 'var(--line)'),
                background: active ? 'var(--red)' : 'var(--bone)',
                color: active ? '#f1eee6' : 'var(--ink)',
                fontFamily: 'var(--mono)',
                fontSize: '9px',
                fontWeight: active ? 700 : 500,
                cursor: 'pointer',
                marginRight: idx === 7 ? '4px' : '0',
                transition: 'background 140ms ease, color 140ms ease, border-color 140ms ease',
              }}
            >
              {fdi}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="section-number" style={{ margin: 0 }}>
          FDI Tooth Chart ({selectedTeeth.length} tagged)
        </span>
        {selectedTeeth.length > 0 && onClear && (
          <button
            type="button"
            onClick={onClear}
            style={{
              background: 'none',
              border: 0,
              padding: 0,
              cursor: 'pointer',
              fontFamily: 'var(--mono)',
              fontSize: '9px',
              textTransform: 'uppercase',
              textDecoration: 'underline',
              color: 'var(--muted)',
            }}
          >
            Clear
          </button>
        )}
      </div>

      {renderRow(UPPER_RIGHT, UPPER_LEFT, 'Upper Arch (Q1 / Q2)')}
      {renderRow(LOWER_RIGHT, LOWER_LEFT, 'Lower Arch (Q4 / Q3)')}

      {selectedTeeth.length > 0 && (
        <div
          style={{
            fontFamily: 'var(--mono)',
            fontSize: '10px',
            color: 'var(--ink-soft)',
            paddingTop: '4px',
          }}
        >
          Tagged: {selectedTeeth.map((t) => `#${t}`).join(', ')}
        </div>
      )}
    </div>
  );
}
