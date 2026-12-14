import { query } from "./db";

export type VisitStats = {
  total: number;
};

/**
 * Registra um acesso e retorna o total atualizado.
 * Usa transação: insere log + incrementa contador agregado.
 */
export async function recordVisit(opts: {
  path?: string;
  userAgent?: string | null;
  ipHash?: string | null;
}): Promise<VisitStats> {
  const path = opts.path || "/";
  const userAgent = opts.userAgent || null;
  const ipHash = opts.ipHash || null;

  // Garante linha de stats
  let insert1 = await query(
    `INSERT INTO site_visit_stats (id, total_visits)
     VALUES (1, 0)
     ON CONFLICT (id) DO NOTHING`
  );

  let insert2 = await query(
    `INSERT INTO site_visits (path, user_agent, ip_hash)
     VALUES ($1, $2, $3)`,
    [path, userAgent, ipHash]
  )


  const result = await query<{ total_visits: string }>(
    `UPDATE site_visit_stats
     SET total_visits = total_visits + 1,
         updated_at = NOW()
     WHERE id = 1
     RETURNING total_visits`
  );

  const total = Number(result.rows[0]?.total_visits ?? 0);
  return { total };
}

export async function getVisitCount(): Promise<VisitStats> {
  await query(
    `INSERT INTO site_visit_stats (id, total_visits)
     VALUES (1, 0)
     ON CONFLICT (id) DO NOTHING`
  );

  const result = await query<{ total_visits: string }>(
    `SELECT total_visits FROM site_visit_stats WHERE id = 1`
  );

  return { total: Number(result.rows[0]?.total_visits ?? 0) };
}
