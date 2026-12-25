import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Icon } from '../../../components/patient/icons/Icon';
import { images } from '../../../assets';
import { useApp } from '../../../context/AppStore';
import type { SharedAccess } from '../../../types/patient';
import { isShareActive, isShareExpired } from '../../../utils/careStatus';

type ShareTab = 'Active' | 'Revoked' | 'Expired';

const tabOf = (share: SharedAccess): ShareTab =>
  share.status === 'Revoked' ? 'Revoked' : isShareExpired(share) ? 'Expired' : 'Active';

export default function SharedRecordsPage() {
  const { shares, records, doctors, openModal, revokeShare } = useApp();
  const [tab, setTab] = useState<ShareTab>('Active');
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [params, setParams] = useSearchParams();
  const requestedId = params.get('share');

  // A header search result links here with ?share=<id>: open that share, then tidy the address.
  useEffect(() => {
    if (!requestedId) return;
    const share = shares.find((item) => item.id === requestedId);
    if (share) {
      setTab(tabOf(share));
      setDetailsId(share.id);
    }
    setParams({}, { replace: true });
  }, [requestedId, shares, setParams]);

  const current = shares.filter((share) => tabOf(share) === tab);
  const activeShares = shares.filter(isShareActive);
  const activeCount = activeShares.length;
  const expiredCount = shares.filter(isShareExpired).length;
  const totalRecordsShared = new Set(activeShares.flatMap((share) => share.recordIds)).size;

  return (
    <>
      <section className="sh">
        <svg width="64" height="70" viewBox="0 0 64 70" aria-hidden="true">
          <path
            d="M32 3l26 9v22c0 17-11 28-26 33C17 62 6 51 6 34V12z"
            fill="#1f9e86"
            stroke="#0f5a4b"
            strokeWidth="3"
          />
          <path d="M32 22v24M20 34h24" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
        </svg>
        <div>
          <b>You control who can access your medical records</b>
          <p>
            Sharing settings are stored on this device. Clinic authorization is not connected yet.
          </p>
        </div>
        <button className="btn" onClick={() => openModal({ kind: 'share' })}>
          Share Records <Icon name="arr" />
        </button>
      </section>
      <section className="g5">
        <div>
          <div className="tbar">
            {(
              [
                ['Active', activeCount],
                ['Revoked', shares.filter((share) => share.status === 'Revoked').length],
                ['Expired', expiredCount],
              ] as [ShareTab, number][]
            ).map(([name, count]) => (
              <button
                key={name}
                className={tab === name ? 'tp on' : 'tp'}
                onClick={() => setTab(name)}
              >
                <Icon name={name === 'Active' ? 'share' : name === 'Revoked' ? 'x' : 'clock'} />
                {name} ({count})
              </button>
            ))}
          </div>
          <div className="card shared-list">
            {current.map((share) => {
              const doctor = doctors.find((item) => item.id === share.doctorId);
              const isExpired = isShareExpired(share);
              return (
                <article className="shr" key={share.id}>
                  <div className="pa">
                    <img src={doctor ? images[doctor.avatar] : images.doctor1} alt="" />
                  </div>
                  <div>
                    <div className="nm">{share.doctorName}</div>
                    <div className="sb">
                      {share.specialty} • {share.hospital}
                    </div>
                    <div className="mt">
                      <span>
                        <Icon name="folder" /> {share.recordIds.length} record
                        {share.recordIds.length === 1 ? '' : 's'}
                      </span>
                      <span>
                        <Icon name="cal" /> Shared{' '}
                        {new Date(`${share.createdAt}T00:00:00`).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <div className="stc">
                    <span
                      className={`sp4 ${share.status === 'Revoked' ? 'ex' : isExpired ? 'wa' : 'ok'}`}
                    >
                      {share.status === 'Revoked' ? 'Revoked' : isExpired ? 'Expired' : 'Active'}
                    </span>
                    <small>
                      {share.permission} · Expires{' '}
                      {new Date(`${share.expiresAt}T00:00:00`).toLocaleDateString()}
                    </small>
                  </div>
                  <div className="share-actions">
                    <button
                      className="vac action-button"
                      onClick={() => setDetailsId(detailsId === share.id ? null : share.id)}
                    >
                      <Icon name="eye" />
                      {detailsId === share.id ? 'Hide' : 'View Access'}
                    </button>
                    {share.status === 'Active' && !isExpired && (
                      <button
                        className="vac action-button danger-text"
                        onClick={() =>
                          openModal({
                            kind: 'confirm',
                            title: 'Revoke record access?',
                            message: `${share.doctorName} will be removed from this local sharing list. No backend authorization is configured.`,
                            confirmLabel: 'Revoke access',
                            danger: true,
                            onConfirm: () => revokeShare(share.id),
                          })
                        }
                      >
                        <Icon name="x" /> Revoke
                      </button>
                    )}
                  </div>
                  {detailsId === share.id && (
                    <div className="share-detail">
                      <b>Shared documents</b>
                      {share.recordIds.map((id) => (
                        <span key={id}>
                          {records.find((record) => record.id === id)?.title ?? 'Removed record'}
                        </span>
                      ))}
                      <span>Permission: {share.permission}</span>
                      <span>
                        Access status:{' '}
                        {share.status === 'Revoked' ? 'Revoked' : isExpired ? 'Expired' : 'Active'}
                      </span>
                    </div>
                  )}
                </article>
              );
            })}
            {!current.length && <p className="empty">No {tab.toLowerCase()} record shares.</p>}
          </div>
        </div>
        <div>
          <div className="card as">
            <div className="h">
              <Icon name="clock" style={{ color: 'var(--pri)', width: '26px', height: '26px' }} />
              <h3>Access Summary</h3>
            </div>
            <div className="t4">
              <div>
                <b>
                  <Icon name="share" style={{ color: '#1f9e86' }} />
                  {activeCount}
                </b>
                <small>Active Shares</small>
              </div>
              <div>
                <b>
                  <Icon name="clock" style={{ color: '#e9a21c' }} />0
                </b>
                <small>Pending Requests</small>
              </div>
              <div>
                <b>
                  <Icon name="clock" style={{ color: '#6b7f7b' }} />
                  {expiredCount}
                </b>
                <small>Expired Shares</small>
              </div>
              <div>
                <b>
                  <Icon name="folder" style={{ color: '#1f9e86' }} />
                  {totalRecordsShared}
                </b>
                <small>Unique Records Shared</small>
              </div>
            </div>
          </div>
          <div className="pv">
            <Icon name="lock" />
            <div>
              <b>Privacy note</b>
              <small>
                This version cannot grant, verify, or revoke access in a real healthcare system.
              </small>
            </div>
          </div>
          <div className="card qa2">
            <div className="h">
              <Icon name="bolt" style={{ color: 'var(--pri)', width: '22px' }} />
              <h3 style={{ fontSize: '18px' }}>Quick Actions</h3>
            </div>
            <div className="g">
              <button onClick={() => openModal({ kind: 'share' })}>
                <Icon name="up" />
                Share New Records
              </button>
              <button className="dk" onClick={() => setTab('Active')}>
                <Icon name="users" />
                Manage Active Access
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
